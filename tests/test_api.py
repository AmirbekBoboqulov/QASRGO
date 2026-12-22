from datetime import timedelta

from django.test import override_settings
from django.utils import timezone
from rest_framework.test import APITestCase

from catalog.models import Category, Product, ProductVariant
from commerce.models import Cart, CartItem
from users.models import User


class QasrgoApiSmokeTests(APITestCase):
    def setUp(self):
        self.category = Category.objects.create(name_uz='Divanlar', slug='divanlar')
        self.product = Product.objects.create(
            category=self.category,
            name='Verde divan',
            slug='verde-divan',
            sku='QG-VERDE-001',
            base_price=14900000,
            status=Product.Status.ACTIVE,
            is_featured=True,
        )
        self.variant = ProductVariant.objects.create(
            product=self.product,
            size_label='3 o‘rinli',
            sku='QG-VERDE-001-3',
            price=14900000,
            stock_qty=5,
        )
        self.user = User.objects.create_user(phone='998901234567', full_name='Test Customer')

    def test_public_catalog_api(self):
        response = self.client.get('/api/catalog/products/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data[0]['slug'], 'verde-divan')

    @override_settings(PLAYMOBILE_LOGIN='', PLAYMOBILE_PASSWORD='', DEBUG=True)
    def test_otp_request_in_debug_mode(self):
        response = self.client.post('/api/auth/request-otp/', {'phone': '+998 90 123 45 67'}, format='json')
        self.assertEqual(response.status_code, 200)
        self.assertIn('debug_code', response.data)

    def test_guest_cart_api(self):
        response = self.client.post('/api/cart/items/', {'variant_id': self.variant.id, 'qty': 2}, format='json')
        self.assertEqual(response.status_code, 201)
        self.assertEqual(response.data['item_count'], 2)
        self.assertEqual(response.data['total'], 29800000)

    def test_authenticated_profile_api(self):
        self.client.force_authenticate(user=self.user)
        response = self.client.get('/api/users/profile/')
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data['phone'], self.user.phone)
