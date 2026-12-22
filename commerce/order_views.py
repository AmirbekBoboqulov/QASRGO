import secrets

from django.db import transaction
from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from users.models import Address

from catalog.models import ProductVariant

from .models import Cart, InstallmentPlan, Order, OrderItem, OrderStatusHistory
from .order_serializers import CheckoutSerializer, OrderSerializer


def make_order_number():
    return f'QG-{secrets.token_hex(5).upper()}'


class CheckoutView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        serializer = CheckoutSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        cart = Cart.objects.select_for_update().filter(user=request.user).first()
        if not cart or not cart.items.exists():
            return Response({'detail': 'Cart is empty.'}, status=400)

        items = list(cart.items.select_for_update(of=('self',)).select_related('variant__product', 'variant__color'))
        locked_variants = {
            variant.id: variant
            for variant in ProductVariant.objects.select_for_update().filter(id__in=[item.variant_id for item in items])
        }
        for item in items:
            item.variant = locked_variants[item.variant_id]
        for item in items:
            if not item.variant.is_active or item.variant.product.status != 'active':
                return Response({'detail': f'{item.variant.product.name} is no longer available.'}, status=400)
            if item.qty > item.variant.stock_qty:
                return Response({'detail': f'Not enough stock for {item.variant.product.name}.'}, status=400)

        address = None
        address_id = serializer.validated_data.get('address_id')
        if address_id:
            address = Address.objects.filter(id=address_id, user=request.user).first()
            if not address:
                return Response({'address_id': ['Address not found.']}, status=400)

        subtotal = cart.subtotal()
        discount = cart.discount()
        delivery_fee = 0
        order = Order.objects.create(
            number=make_order_number(),
            user=request.user,
            address=address,
            subtotal=subtotal,
            discount=discount,
            delivery_fee=delivery_fee,
            total=subtotal - discount + delivery_fee,
            promo_code=cart.promo_code,
            payment_method=serializer.validated_data['payment_method'],
            delivery_date=serializer.validated_data.get('delivery_date'),
            delivery_slot=serializer.validated_data.get('delivery_slot', ''),
            comment=serializer.validated_data.get('comment', ''),
        )

        OrderItem.objects.bulk_create([
            OrderItem(
                order=order,
                variant=item.variant,
                product_name=item.variant.product.name,
                color_name=item.variant.color.name if item.variant.color else '',
                size_label=item.variant.size_label,
                unit_price=item.variant.price,
                qty=item.qty,
                line_total=item.variant.price * item.qty,
            )
            for item in items
        ])
        OrderStatusHistory.objects.create(order=order, status=order.status, changed_by=request.user)
        if order.payment_method == Order.PaymentMethod.INSTALLMENT:
            months = int(serializer.validated_data.get('installment_months', '12'))
            InstallmentPlan.objects.create(order=order, months=months, monthly_amount=order.total // months)
        if cart.promo_code:
            cart.promo_code.used_count += 1
            cart.promo_code.save(update_fields=['used_count'])
        cart.items.all().delete()
        cart.promo_code = None
        cart.save(update_fields=['promo_code', 'updated_at'])
        return Response(OrderSerializer(order, context={'request': request}).data, status=status.HTTP_201_CREATED)


class OrderListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        orders = Order.objects.filter(user=request.user).prefetch_related('items', 'status_history')
        return Response(OrderSerializer(orders, many=True, context={'request': request}).data)


class OrderDetailView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request, number):
        order = Order.objects.filter(user=request.user, number=number).prefetch_related('items', 'status_history').first()
        if not order:
            return Response({'detail': 'Order not found.'}, status=404)
        return Response(OrderSerializer(order, context={'request': request}).data)
