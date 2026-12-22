from django.urls import path

from .favorite_views import FavoriteListView, FavoriteToggleView

urlpatterns = [
    path('', FavoriteListView.as_view(), name='favorite-list'),
    path('<int:product_id>/toggle/', FavoriteToggleView.as_view(), name='favorite-toggle'),
]
