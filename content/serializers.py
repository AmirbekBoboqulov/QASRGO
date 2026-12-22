from rest_framework import serializers

from catalog.serializers import CategorySerializer, ProductListSerializer, RoomTypeSerializer

from .models import Banner, PromoCode


class BannerSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Banner
        fields = ('id', 'title', 'subtitle', 'kicker', 'image_url', 'link_url', 'placement', 'sort_order')

    def get_image_url(self, obj):
        return self.context['request'].build_absolute_uri(obj.image.url)


class PromoCodeValidationSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=30)
    subtotal = serializers.IntegerField(min_value=0)


class HomeSerializer(serializers.Serializer):
    banners = BannerSerializer(many=True)
    categories = CategorySerializer(many=True)
    rooms = RoomTypeSerializer(many=True)
    featured_products = ProductListSerializer(many=True)
    new_products = ProductListSerializer(many=True)
