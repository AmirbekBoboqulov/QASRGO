from rest_framework.routers import DefaultRouter

from .views import CategoryViewSet, ProductViewSet, RoomTypeViewSet

router = DefaultRouter()
router.register('categories', CategoryViewSet, basename='category')
router.register('rooms', RoomTypeViewSet, basename='room')
router.register('products', ProductViewSet, basename='product')

urlpatterns = router.urls
