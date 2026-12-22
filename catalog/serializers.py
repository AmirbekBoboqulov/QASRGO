from rest_framework import serializers

from .models import Category, Product, ProductImage, ProductVariant, RoomType


class CategorySerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = Category
        fields = ('id', 'name_uz', 'name_ru', 'slug', 'image_url', 'sort_order', 'parent_id')

    def get_image_url(self, obj):
        if not obj.image:
            return None
        return self.context['request'].build_absolute_uri(obj.image.url)


class RoomTypeSerializer(serializers.ModelSerializer):
    class Meta:
        model = RoomType
        fields = ('id', 'name', 'slug')


class ProductImageSerializer(serializers.ModelSerializer):
    image_url = serializers.SerializerMethodField()

    class Meta:
        model = ProductImage
        fields = ('id', 'image_url', 'is_main', 'sort_order', 'variant_id')

    def get_image_url(self, obj):
        return self.context['request'].build_absolute_uri(obj.image.url)


class ProductVariantSerializer(serializers.ModelSerializer):
    color_name = serializers.CharField(source='color.name', read_only=True, allow_null=True)
    color_hex = serializers.CharField(source='color.hex', read_only=True, allow_null=True)

    class Meta:
        model = ProductVariant
        fields = ('id', 'sku', 'color_id', 'color_name', 'color_hex', 'size_label', 'price', 'stock_qty', 'is_active')


class ProductListSerializer(serializers.ModelSerializer):
    category = CategorySerializer(read_only=True)
    primary_image = serializers.SerializerMethodField()
    min_price = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = ('id', 'name', 'slug', 'sku', 'category', 'material', 'base_price', 'old_price', 'min_price',
                  'status', 'is_new', 'is_featured', 'primary_image')

    def get_primary_image(self, obj):
        image = next(iter(obj.images.all()), None)
        if not image:
            return None
        return self.context['request'].build_absolute_uri(image.image.url)

    def get_min_price(self, obj):
        return min((variant.price for variant in obj.variants.all() if variant.is_active), default=obj.base_price)


class ProductDetailSerializer(ProductListSerializer):
    images = ProductImageSerializer(many=True, read_only=True)
    variants = ProductVariantSerializer(many=True, read_only=True)
    rooms = RoomTypeSerializer(many=True, read_only=True)

    class Meta(ProductListSerializer.Meta):
        fields = ProductListSerializer.Meta.fields + ('description', 'collection_id', 'installment_allowed',
                  'width_cm', 'depth_cm', 'height_cm', 'images', 'variants', 'rooms', 'created_at', 'updated_at')
