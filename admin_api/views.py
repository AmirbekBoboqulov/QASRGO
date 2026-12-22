from django.db.models import Count, Sum
from django.db import transaction
from rest_framework import status, viewsets
from rest_framework.decorators import action
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from catalog.models import Category, Product
from commerce.inventory import release_order_stock, reserve_order_stock
from commerce.models import InventoryMovement, Order, OrderStatusHistory
from content.models import Banner, PromoCode

from .permissions import IsAdminOrManager
from .models import AuditLog
from .serializers import (
    AdminBannerSerializer,
    AdminCategorySerializer,
    AdminOrderSerializer,
    AdminProductSerializer,
    AdminPromoCodeSerializer,
    InventoryMovementSerializer,
    OrderStatusSerializer,
)


class AdminModelViewSet(viewsets.ModelViewSet):
    permission_classes = [IsAuthenticated, IsAdminOrManager]


class CategoryAdminViewSet(AdminModelViewSet):
    queryset = Category.objects.all().select_related('parent')
    serializer_class = AdminCategorySerializer


class ProductAdminViewSet(AdminModelViewSet):
    queryset = Product.objects.all().select_related('category', 'collection')
    serializer_class = AdminProductSerializer

    def perform_create(self, serializer):
        product = serializer.save(created_by=self.request.user)
        AuditLog.objects.create(user=self.request.user, action='create', entity='product', entity_id=product.id)


class BannerAdminViewSet(AdminModelViewSet):
    queryset = Banner.objects.all()
    serializer_class = AdminBannerSerializer


class PromoCodeAdminViewSet(AdminModelViewSet):
    queryset = PromoCode.objects.all()
    serializer_class = AdminPromoCodeSerializer


class OrderAdminViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated, IsAdminOrManager]
    queryset = Order.objects.all().select_related('user').prefetch_related('items', 'status_history')
    serializer_class = AdminOrderSerializer
    lookup_field = 'number'
    filterset_fields = ('status', 'payment_status', 'payment_method')
    search_fields = ('number', 'user__full_name', 'user__phone')

    @action(detail=True, methods=['post'], url_path='status')
    @transaction.atomic
    def change_status(self, request, number=None):
        order = self.get_object()
        serializer = OrderStatusSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        new_status = serializer.validated_data['status']
        if order.status == new_status:
            return Response(AdminOrderSerializer(order).data)
        if new_status == Order.Status.PREPARING and order.status == Order.Status.NEW:
            try:
                reserve_order_stock(order, request.user)
            except Exception as exc:
                return Response({'detail': str(exc)}, status=400)
        if new_status in {Order.Status.CANCELLED, Order.Status.RETURNED}:
            release_order_stock(order, request.user)
        order.status = new_status
        order.save(update_fields=('status', 'updated_at'))
        OrderStatusHistory.objects.create(
            order=order,
            status=new_status,
            changed_by=request.user,
            note=serializer.validated_data.get('note', ''),
        )
        AuditLog.objects.create(
            user=request.user,
            action='status_change',
            entity='order',
            entity_id=order.id,
            meta={'status': new_status, 'note': serializer.validated_data.get('note', '')},
        )
        return Response(AdminOrderSerializer(order).data)


class InventoryMovementViewSet(viewsets.ReadOnlyModelViewSet):
    permission_classes = [IsAuthenticated, IsAdminOrManager]
    queryset = InventoryMovement.objects.all().select_related('variant', 'order', 'created_by')
    serializer_class = InventoryMovementSerializer
    filterset_fields = ('reason', 'variant', 'order')

    @action(detail=False, methods=['post'])
    @transaction.atomic
    def adjust(self, request):
        serializer = InventoryMovementSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        variant = serializer.validated_data['variant']
        change_qty = serializer.validated_data['change_qty']
        if variant.stock_qty + change_qty < 0:
            return Response({'detail': 'Stock cannot become negative.'}, status=400)
        variant.stock_qty += change_qty
        variant.save(update_fields=('stock_qty',))
        movement = InventoryMovement.objects.create(
            variant=variant,
            change_qty=change_qty,
            reason=serializer.validated_data['reason'],
            created_by=request.user,
        )
        return Response(InventoryMovementSerializer(movement).data, status=status.HTTP_201_CREATED)


class DashboardView(APIView):
    permission_classes = [IsAuthenticated, IsAdminOrManager]

    def get(self, request):
        return Response({
            'products': Product.objects.filter(status=Product.Status.ACTIVE).count(),
            'customers': request.user.__class__.objects.filter(role='customer').count(),
            'orders': Order.objects.count(),
            'pending_orders': Order.objects.filter(status__in=('new', 'preparing', 'shipping')).count(),
            'revenue': Order.objects.filter(payment_status=Order.PaymentStatus.PAID).aggregate(total=Sum('total'))['total'] or 0,
            'orders_by_status': list(Order.objects.values('status').annotate(count=Count('id')).order_by('status')),
        })
