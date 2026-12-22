from rest_framework import serializers

from catalog.models import ProductVariant

from .models import Cart, CartItem


class CartItemSerializer(serializers.ModelSerializer):
    product_id = serializers.IntegerField(source='variant.product_id', read_only=True)
    product_name = serializers.CharField(source='variant.product.name', read_only=True)
    sku = serializers.CharField(source='variant.sku', read_only=True)
    color = serializers.CharField(source='variant.color.name', read_only=True, allow_null=True)
    size_label = serializers.CharField(source='variant.size_label', read_only=True)
    unit_price = serializers.IntegerField(source='variant.price', read_only=True)
    line_total = serializers.IntegerField(read_only=True)

    class Meta:
        model = CartItem
        fields = ('id', 'variant', 'product_id', 'product_name', 'sku', 'color', 'size_label', 'unit_price', 'qty', 'line_total')
        read_only_fields = ('id', 'line_total')


class CartSerializer(serializers.ModelSerializer):
    items = CartItemSerializer(many=True, read_only=True)
    subtotal = serializers.SerializerMethodField()
    discount = serializers.SerializerMethodField()
    total = serializers.SerializerMethodField()
    item_count = serializers.SerializerMethodField()

    class Meta:
        model = Cart
        fields = ('id', 'items', 'item_count', 'subtotal', 'discount', 'total', 'promo_code', 'updated_at')

    def get_item_count(self, obj):
        return sum(item.qty for item in obj.items.all())

    def get_subtotal(self, obj):
        return obj.subtotal()

    def get_discount(self, obj):
        return obj.discount()

    def get_total(self, obj):
        return obj.total()


class AddCartItemSerializer(serializers.Serializer):
    variant_id = serializers.IntegerField()
    qty = serializers.IntegerField(min_value=1, max_value=99, default=1)

    def validate_variant_id(self, value):
        try:
            variant = ProductVariant.objects.select_related('product').get(
                id=value, is_active=True, product__status='active',
            )
        except ProductVariant.DoesNotExist as exc:
            raise serializers.ValidationError('Product variant not found.') from exc
        if variant.stock_qty < 1:
            raise serializers.ValidationError('Product variant is out of stock.')
        return value


class UpdateCartItemSerializer(serializers.Serializer):
    qty = serializers.IntegerField(min_value=1, max_value=99)


class ApplyPromoSerializer(serializers.Serializer):
    code = serializers.CharField(max_length=30)
