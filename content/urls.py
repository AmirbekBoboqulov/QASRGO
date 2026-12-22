from django.urls import path

from .views import BannerListView, HomeView, PromoCodeValidateView

urlpatterns = [
    path('home/', HomeView.as_view(), name='home'),
    path('banners/', BannerListView.as_view(), name='banners'),
    path('promo-codes/validate/', PromoCodeValidateView.as_view(), name='promo-code-validate'),
]
