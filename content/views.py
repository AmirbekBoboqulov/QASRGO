from django.db.models import Q
from django.utils import timezone
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Category, Product, RoomType
from catalog.serializers import CategorySerializer, ProductListSerializer, RoomTypeSerializer

from .models import Banner, PromoCode
from .serializers import BannerSerializer, HomeSerializer, PromoCodeValidationSerializer


def live_banners():
    now = timezone.now()
    return Banner.objects.filter(is_active=True).filter(
        Q(starts_at__isnull=True) | Q(starts_at__lte=now),
        Q(ends_at__isnull=True) | Q(ends_at__gte=now),
    )


class HomeView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        products = Product.objects.filter(status=Product.Status.ACTIVE).select_related('category').prefetch_related('images', 'variants')
        data = {
            'banners': live_banners().filter(placement=Banner.Placement.WEB_HERO),
            'categories': Category.objects.filter(is_active=True, parent__isnull=True)[:8],
            'rooms': RoomType.objects.all()[:6],
            'featured_products': products.filter(is_featured=True)[:8],
            'new_products': products.filter(is_new=True)[:8],
        }
        return Response(HomeSerializer(data, context={'request': request}).data)


class BannerListView(APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        placement = request.query_params.get('placement', Banner.Placement.WEB_HERO)
        return Response(BannerSerializer(live_banners().filter(placement=placement), many=True, context={'request': request}).data)


class PromoCodeValidateView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = PromoCodeValidationSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        code = serializer.validated_data['code'].strip().upper()
        subtotal = serializer.validated_data['subtotal']
        try:
            promo = PromoCode.objects.get(code=code)
        except PromoCode.DoesNotExist:
            return Response({'valid': False, 'detail': 'Promo code not found.'}, status=status.HTTP_404_NOT_FOUND)

        discount = promo.calculate_discount(subtotal)
        if discount == 0:
            return Response({'valid': False, 'detail': 'Promo code is not valid for this order.'}, status=400)
        return Response({'valid': True, 'code': promo.code, 'discount': discount, 'total': subtotal - discount})
