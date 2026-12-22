import hashlib
import logging
import random
import re
from datetime import timedelta

from django.conf import settings
from django.core.cache import cache
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import OtpCode, User
from .serializers import RequestOtpSerializer, UserSerializer, VerifyOtpSerializer
from .services import PlayMobileError, send_sms

logger = logging.getLogger(__name__)


def normalize_phone(phone: str) -> str:
    digits = re.sub(r'\D', '', phone)
    if digits.startswith('998') and len(digits) == 12:
        return digits
    if digits.startswith('8') and len(digits) == 11:
        return f'998{digits[1:]}'
    if len(digits) == 9:
        return f'998{digits}'
    raise ValueError('Phone must be a valid Uzbekistan number.')


class RequestOtpView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = RequestOtpSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            phone = normalize_phone(serializer.validated_data['phone'])
        except ValueError as exc:
            return Response({'phone': [str(exc)]}, status=status.HTTP_400_BAD_REQUEST)

        cache_key = f'otp-request:{phone}'
        if cache.get(cache_key):
            return Response({'detail': 'Please wait before requesting another code.'}, status=429)

        code = f'{random.SystemRandom().randint(0, 999999):06d}'
        expires_at = timezone.now() + timedelta(seconds=settings.OTP_TTL_SECONDS)
        OtpCode.objects.filter(phone=phone, expires_at__lt=timezone.now()).delete()
        OtpCode.objects.create(
            phone=phone,
            code_hash=hashlib.sha256(code.encode()).hexdigest(),
            expires_at=expires_at,
        )

        try:
            message_id = send_sms(phone, f'QASRGO: Tasdiqlash kodi {code}. Kod {settings.OTP_TTL_SECONDS // 60} daqiqa amal qiladi.')
        except PlayMobileError:
            if not settings.DEBUG:
                return Response({'detail': 'SMS service is unavailable.'}, status=503)
            logger.warning('Playmobile is not configured; OTP for %s is %s', phone, code)
            message_id = None

        cache.set(cache_key, True, timeout=60)
        response = {'detail': 'Verification code sent.', 'message_id': message_id}
        if settings.DEBUG:
            response['debug_code'] = code
        return Response(response, status=status.HTTP_200_OK)


class VerifyOtpView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = VerifyOtpSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        try:
            phone = normalize_phone(serializer.validated_data['phone'])
        except ValueError as exc:
            return Response({'phone': [str(exc)]}, status=status.HTTP_400_BAD_REQUEST)

        otp = OtpCode.objects.filter(phone=phone).first()
        if not otp or otp.is_expired:
            return Response({'detail': 'Code is invalid or expired.'}, status=400)
        if otp.attempts >= 5:
            otp.delete()
            return Response({'detail': 'Too many attempts.'}, status=429)

        expected = hashlib.sha256(serializer.validated_data['code'].encode()).hexdigest()
        if otp.code_hash != expected:
            otp.attempts += 1
            otp.save(update_fields=['attempts'])
            return Response({'detail': 'Code is invalid or expired.'}, status=400)

        otp.delete()
        user, created = User.objects.get_or_create(phone=phone, defaults={
            'full_name': serializer.validated_data.get('full_name', ''),
        })
        if not created and serializer.validated_data.get('full_name') and not user.full_name:
            user.full_name = serializer.validated_data['full_name']
            user.save(update_fields=['full_name', 'updated_at'])

        refresh = RefreshToken.for_user(user)
        return Response({
            'user': UserSerializer(user).data,
            'tokens': {'refresh': str(refresh), 'access': str(refresh.access_token)},
        })
