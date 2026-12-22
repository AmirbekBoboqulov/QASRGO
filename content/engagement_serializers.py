from rest_framework import serializers

from .models import ConsultationRequest, Subscriber


class ConsultationRequestSerializer(serializers.ModelSerializer):
    class Meta:
        model = ConsultationRequest
        fields = ('id', 'product', 'type', 'name', 'phone', 'preferred_at', 'status', 'created_at')
        read_only_fields = ('id', 'status', 'created_at')


class SubscriberSerializer(serializers.ModelSerializer):
    class Meta:
        model = Subscriber
        fields = ('contact', 'source')
