from django.urls import path

from .payment_views import click_complete, click_prepare, payme_endpoint

urlpatterns = [
    path('click/prepare/', click_prepare, name='click-prepare'),
    path('click/complete/', click_complete, name='click-complete'),
    path('payme/', payme_endpoint, name='payme-merchant'),
]
