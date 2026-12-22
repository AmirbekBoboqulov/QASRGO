"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.conf import settings
from django.conf.urls.static import static
from django.urls import path
from django.urls import include
from django.views.generic import TemplateView
from django.views.static import serve
from drf_spectacular.views import SpectacularAPIView, SpectacularRedocView, SpectacularSwaggerView

from users.views import RequestOtpView, VerifyOtpView

urlpatterns = [
    path('', TemplateView.as_view(template_name='index.html'), name='frontend-home'),
    path('index.html', TemplateView.as_view(template_name='index.html')),
    path('catalog.html', TemplateView.as_view(template_name='catalog.html')),
    path('product.html', TemplateView.as_view(template_name='product.html')),
    path('cart.html', TemplateView.as_view(template_name='cart.html')),
    path('profile.html', TemplateView.as_view(template_name='profile.html')),
    path('admin.html', TemplateView.as_view(template_name='admin.html')),
    path('assets/<path:path>', serve, {'document_root': settings.BASE_DIR / 'assets'}),
    path('admin/', admin.site.urls),
    path('api/schema/', SpectacularAPIView.as_view(), name='schema'),
    path('api/docs/', SpectacularSwaggerView.as_view(url_name='schema'), name='swagger-ui'),
    path('api/redoc/', SpectacularRedocView.as_view(url_name='schema'), name='redoc'),
    path('api/auth/request-otp/', RequestOtpView.as_view(), name='request-otp'),
    path('api/auth/verify-otp/', VerifyOtpView.as_view(), name='verify-otp'),
    path('api/users/', include('users.urls')),
    path('api/catalog/', include('catalog.urls')),
    path('api/favorites/', include('catalog.favorite_urls')),
    path('api/catalog/', include('catalog.review_urls')),
    path('api/content/', include('content.urls')),
    path('api/content/', include('content.engagement_urls')),
    path('api/cart/', include('commerce.urls')),
    path('api/orders/', include('commerce.order_urls')),
    path('api/payments/', include('commerce.payment_urls')),
    path('api/admin/', include('admin_api.urls')),
]
