from django.db.models import Prefetch
from rest_framework import viewsets
from rest_framework.permissions import AllowAny

from .filters import ProductFilter
from .models import Category, Product, ProductVariant, RoomType
from .serializers import CategorySerializer, ProductDetailSerializer, ProductListSerializer, RoomTypeSerializer


class CategoryViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    serializer_class = CategorySerializer
    lookup_field = 'slug'

    def get_queryset(self):
        return Category.objects.filter(is_active=True).select_related('parent')


class RoomTypeViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    serializer_class = RoomTypeSerializer
    lookup_field = 'slug'

    def get_queryset(self):
        return RoomType.objects.all()


class ProductViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [AllowAny]
    lookup_field = 'slug'
    filterset_class = ProductFilter
    search_fields = ('name', 'sku', 'description', 'material')
    ordering_fields = ('base_price', 'created_at', 'name')
    ordering = ('-created_at',)

    def get_queryset(self):
        active_variants = ProductVariant.objects.filter(is_active=True).select_related('color')
        queryset = Product.objects.filter(status=Product.Status.ACTIVE).select_related('category', 'collection').prefetch_related(
            'rooms',
            'images',
            Prefetch('variants', queryset=active_variants),
        ).distinct()
        if self.action == 'retrieve':
            return queryset
        return queryset

    def get_serializer_class(self):
        return ProductDetailSerializer if self.action == 'retrieve' else ProductListSerializer
