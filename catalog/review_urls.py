from django.urls import path

from .review_views import ProductReviewListCreateView

urlpatterns = [
    path('products/<slug:slug>/reviews/', ProductReviewListCreateView.as_view(), name='product-reviews'),
]
