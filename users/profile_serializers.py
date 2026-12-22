from rest_framework import serializers

from .models import Address, User


class ProfileSerializer(serializers.ModelSerializer):
    class Meta:
        model = User
        fields = ('id', 'full_name', 'phone', 'email', 'role', 'avatar_url', 'is_active', 'created_at')
        read_only_fields = ('id', 'phone', 'role', 'is_active', 'created_at')


class AddressSerializer(serializers.ModelSerializer):
    class Meta:
        model = Address
        fields = ('id', 'title', 'region', 'district', 'street', 'house', 'apartment', 'floor', 'has_elevator', 'lat', 'lng', 'is_default')
        read_only_fields = ('id',)
