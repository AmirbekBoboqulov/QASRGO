import django_filters

from .models import Product


class ProductFilter(django_filters.FilterSet):
    category = django_filters.CharFilter(field_name='category__slug')
    room = django_filters.CharFilter(field_name='rooms__slug')
    material = django_filters.CharFilter(field_name='material', lookup_expr='icontains')
    color = django_filters.CharFilter(field_name='variants__color__name', lookup_expr='icontains')
    min_price = django_filters.NumberFilter(field_name='base_price', lookup_expr='gte')
    max_price = django_filters.NumberFilter(field_name='base_price', lookup_expr='lte')
    is_new = django_filters.BooleanFilter()
    is_featured = django_filters.BooleanFilter()

    class Meta:
        model = Product
        fields = ('category', 'room', 'material', 'color', 'min_price', 'max_price', 'is_new', 'is_featured')
