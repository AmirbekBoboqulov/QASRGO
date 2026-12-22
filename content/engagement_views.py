from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from .engagement_serializers import ConsultationRequestSerializer, SubscriberSerializer
from .models import ConsultationRequest, Subscriber


class ConsultationRequestCreateView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ConsultationRequestSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        user = request.user if request.user.is_authenticated else None
        request_obj = serializer.save(user=user)
        return Response(ConsultationRequestSerializer(request_obj).data, status=status.HTTP_201_CREATED)


class SubscriberCreateView(APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = SubscriberSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        subscriber, created = Subscriber.objects.get_or_create(
            contact=serializer.validated_data['contact'],
            defaults={'source': serializer.validated_data.get('source', '')},
        )
        return Response({'subscribed': True, 'created': created}, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)
