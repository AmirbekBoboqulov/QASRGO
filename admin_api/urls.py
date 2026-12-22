from django.urls import include, path
from rest_framework.routers import DefaultRouter

from .views import BannerAdminViewSet, CategoryAdminViewSet, DashboardView, InventoryMovementViewSet, OrderAdminViewSet, ProductAdminViewSet, PromoCodeAdminViewSet

router = DefaultRouter()
router.register('categories', CategoryAdminViewSet, basename='admin-category')
router.register('products', ProductAdminViewSet, basename='admin-product')
router.register('banners', BannerAdminViewSet, basename='admin-banner')
router.register('promo-codes', PromoCodeAdminViewSet, basename='admin-promo-code')
router.register('orders', OrderAdminViewSet, basename='admin-order')
router.register('inventory', InventoryMovementViewSet, basename='admin-inventory')

urlpatterns = [
    path('dashboard/', DashboardView.as_view(), name='admin-dashboard'),
    path('', include(router.urls)),
]
