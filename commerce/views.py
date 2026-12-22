import uuid

from django.db import transaction
from rest_framework import status
from rest_framework.permissions import AllowAny
from rest_framework.response import Response
from rest_framework.views import APIView

from content.models import PromoCode

from .models import Cart, CartItem
from .serializers import AddCartItemSerializer, ApplyPromoSerializer, CartSerializer, UpdateCartItemSerializer


class CartMixin:
    def get_cart(self, request):
        if request.user.is_authenticated:
            cart, _ = Cart.objects.get_or_create(user=request.user)
            return cart, None

        session_id = request.headers.get('X-Session-ID') or request.COOKIES.get('cart_session_id')
        created_session_id = None
        if not session_id:
            session_id = uuid.uuid4().hex
            created_session_id = session_id
        cart, _ = Cart.objects.get_or_create(session_id=session_id)
        return cart, created_session_id

    def response_with_cart(self, request, cart, status_code=status.HTTP_200_OK, created_session_id=None):
        response = Response(CartSerializer(cart, context={'request': request}).data, status=status_code)
        if created_session_id:
            response.set_cookie('cart_session_id', created_session_id, max_age=60 * 60 * 24 * 30, httponly=True, samesite='Lax')
        return response


class CartView(CartMixin, APIView):
    permission_classes = [AllowAny]

    def get(self, request):
        cart, created_session_id = self.get_cart(request)
        return self.response_with_cart(request, cart, created_session_id=created_session_id)


class CartItemCreateView(CartMixin, APIView):
    permission_classes = [AllowAny]

    @transaction.atomic
    def post(self, request):
        serializer = AddCartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart, created_session_id = self.get_cart(request)
        item, created = CartItem.objects.get_or_create(
            cart=cart,
            variant_id=serializer.validated_data['variant_id'],
            defaults={'qty': serializer.validated_data['qty']},
        )
        if not created:
            item.qty += serializer.validated_data['qty']
            item.save(update_fields=['qty'])
        return self.response_with_cart(request, cart, status.HTTP_201_CREATED, created_session_id)


class CartItemDetailView(CartMixin, APIView):
    permission_classes = [AllowAny]

    def patch(self, request, item_id):
        cart, created_session_id = self.get_cart(request)
        item = CartItem.objects.filter(cart=cart, id=item_id).first()
        if not item:
            return Response({'detail': 'Cart item not found.'}, status=404)
        serializer = UpdateCartItemSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        item.qty = serializer.validated_data['qty']
        item.save(update_fields=['qty'])
        return self.response_with_cart(request, cart, created_session_id=created_session_id)

    def delete(self, request, item_id):
        cart, created_session_id = self.get_cart(request)
        deleted, _ = CartItem.objects.filter(cart=cart, id=item_id).delete()
        if not deleted:
            return Response({'detail': 'Cart item not found.'}, status=404)
        return self.response_with_cart(request, cart, created_session_id=created_session_id)


class ApplyPromoView(CartMixin, APIView):
    permission_classes = [AllowAny]

    def post(self, request):
        serializer = ApplyPromoSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart, created_session_id = self.get_cart(request)
        try:
            promo = PromoCode.objects.get(code=serializer.validated_data['code'].strip().upper())
        except PromoCode.DoesNotExist:
            return Response({'detail': 'Promo code not found.'}, status=404)
        if promo.calculate_discount(cart.subtotal()) == 0:
            return Response({'detail': 'Promo code is not valid for this cart.'}, status=400)
        cart.promo_code = promo
        cart.save(update_fields=['promo_code', 'updated_at'])
        return self.response_with_cart(request, cart, created_session_id=created_session_id)
