from rest_framework import serializers

from catalog.models import Category, Product
from commerce.models import Order
from commerce.models import InventoryMovement
from content.models import Banner, PromoCode


class AdminCategorySerializer(serializers.ModelSerializer):
    class Meta:
        model = Category
        fields = '__all__'


class AdminProductSerializer(serializers.ModelSerializer):
    class Meta:
        model = Product
        fields = ('id', 'category', 'collection', 'name', 'slug', 'sku', 'description', 'material', 'base_price',
                  'old_price', 'status', 'is_new', 'is_featured', 'show_in_app', 'installment_allowed',
                  'width_cm', 'depth_cm', 'height_cm', 'created_by', 'created_at', 'updated_at')
        read_only_fields = ('id', 'created_by', 'created_at', 'updated_at')


class AdminBannerSerializer(serializers.ModelSerializer):
    class Meta:
        model = Banner
        fields = '__all__'


class AdminPromoCodeSerializer(serializers.ModelSerializer):
    class Meta:
        model = PromoCode
        fields = '__all__'
        extra_kwargs = {'code': {'validators': []}}

    def validate_code(self, value):
        return value.strip().upper()


class AdminOrderSerializer(serializers.ModelSerializer):
    customer_name = serializers.CharField(source='user.full_name', read_only=True)
    customer_phone = serializers.CharField(source='user.phone', read_only=True)

    class Meta:
        model = Order
        fields = ('id', 'number', 'customer_name', 'customer_phone', 'status', 'subtotal', 'discount', 'delivery_fee',
                  'total', 'payment_method', 'payment_status', 'delivery_date', 'delivery_slot', 'comment', 'created_at')


class OrderStatusSerializer(serializers.Serializer):
    status = serializers.ChoiceField(choices=Order.Status.choices)
    note = serializers.CharField(required=False, allow_blank=True)


class InventoryMovementSerializer(serializers.ModelSerializer):
    class Meta:
        model = InventoryMovement
        fields = ('id', 'variant', 'change_qty', 'reason', 'order', 'created_by', 'created_at')
        read_only_fields = ('id', 'order', 'created_by', 'created_at')
