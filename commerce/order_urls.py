from django.urls import path

from .order_views import CheckoutView, OrderDetailView, OrderListView

urlpatterns = [
    path('checkout/', CheckoutView.as_view(), name='order-checkout'),
    path('', OrderListView.as_view(), name='order-list'),
    path('<str:number>/', OrderDetailView.as_view(), name='order-detail'),
]
