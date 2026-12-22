from django.conf import settings
from django.db import models

from catalog.models import ProductVariant
from content.models import PromoCode


class Cart(models.Model):
    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, null=True, blank=True, related_name='cart')
    session_id = models.CharField(max_length=64, unique=True, null=True, blank=True)
    promo_code = models.ForeignKey(PromoCode, on_delete=models.SET_NULL, null=True, blank=True, related_name='carts')
    updated_at = models.DateTimeField(auto_now=True)

    def subtotal(self):
        return sum(item.line_total for item in self.items.select_related('variant').all())

    def discount(self):
        return self.promo_code.calculate_discount(self.subtotal()) if self.promo_code else 0

    def total(self):
        return self.subtotal() - self.discount()


class CartItem(models.Model):
    cart = models.ForeignKey(Cart, on_delete=models.CASCADE, related_name='items')
    variant = models.ForeignKey(ProductVariant, on_delete=models.CASCADE, related_name='cart_items')
    qty = models.PositiveIntegerField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=('cart', 'variant'), name='unique_cart_variant')]

    @property
    def line_total(self):
        return self.variant.price * self.qty


class Order(models.Model):
    class Status(models.TextChoices):
        NEW = 'new', 'New'
        PREPARING = 'preparing', 'Preparing'
        SHIPPING = 'shipping', 'Shipping'
        DELIVERED = 'delivered', 'Delivered'
        CANCELLED = 'cancelled', 'Cancelled'
        RETURNED = 'returned', 'Returned'

    class PaymentMethod(models.TextChoices):
        CLICK = 'click', 'Click'
        PAYME = 'payme', 'Payme'
        INSTALLMENT = 'installment', 'Installment'
        CASH = 'cash', 'Cash'

    class PaymentStatus(models.TextChoices):
        PENDING = 'pending', 'Pending'
        PAID = 'paid', 'Paid'
        FAILED = 'failed', 'Failed'
        REFUNDED = 'refunded', 'Refunded'

    number = models.CharField(max_length=20, unique=True)
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.RESTRICT, related_name='orders')
    address = models.ForeignKey('users.Address', on_delete=models.SET_NULL, null=True, blank=True, related_name='orders')
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.NEW)
    subtotal = models.PositiveBigIntegerField()
    discount = models.PositiveBigIntegerField(default=0)
    delivery_fee = models.PositiveBigIntegerField(default=0)
    total = models.PositiveBigIntegerField()
    promo_code = models.ForeignKey(PromoCode, on_delete=models.SET_NULL, null=True, blank=True, related_name='orders')
    payment_method = models.CharField(max_length=20, choices=PaymentMethod.choices)
    payment_status = models.CharField(max_length=20, choices=PaymentStatus.choices, default=PaymentStatus.PENDING)
    delivery_date = models.DateField(null=True, blank=True)
    delivery_slot = models.CharField(max_length=20, blank=True)
    installer = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_orders')
    comment = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ('-created_at',)
        indexes = [models.Index(fields=('status', 'created_at'))]

    def __str__(self):
        return self.number


class OrderItem(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='items')
    variant = models.ForeignKey(ProductVariant, on_delete=models.RESTRICT, related_name='order_items')
    product_name = models.CharField(max_length=160)
    color_name = models.CharField(max_length=60, blank=True)
    size_label = models.CharField(max_length=60, blank=True)
    unit_price = models.PositiveBigIntegerField()
    qty = models.PositiveIntegerField()
    line_total = models.PositiveBigIntegerField()


class OrderStatusHistory(models.Model):
    order = models.ForeignKey(Order, on_delete=models.CASCADE, related_name='status_history')
    status = models.CharField(max_length=20, choices=Order.Status.choices)
    changed_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='order_status_changes')
    note = models.TextField(blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('created_at',)


class Payment(models.Model):
    class Provider(models.TextChoices):
        CLICK = 'click', 'Click'
        PAYME = 'payme', 'Payme'

    class Status(models.TextChoices):
        PENDING = 'pending', 'Pending'
        PAID = 'paid', 'Paid'
        FAILED = 'failed', 'Failed'
        REFUNDED = 'refunded', 'Refunded'

    order = models.ForeignKey(Order, on_delete=models.RESTRICT, related_name='payments')
    provider = models.CharField(max_length=20, choices=Provider.choices)
    provider_txn_id = models.CharField(max_length=100, unique=True, null=True, blank=True)
    provider_prepare_id = models.CharField(max_length=100, unique=True, null=True, blank=True)
    amount = models.PositiveBigIntegerField()
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.PENDING)
    provider_state = models.IntegerField(default=1)
    paid_at = models.DateTimeField(null=True, blank=True)
    raw_payload = models.JSONField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)


class InventoryMovement(models.Model):
    class Reason(models.TextChoices):
        PURCHASE = 'purchase', 'Purchase'
        SALE = 'sale', 'Sale'
        RETURN = 'return', 'Return'
        ADJUST = 'adjust', 'Adjustment'
        RESERVE = 'reserve', 'Reserve'
        RELEASE = 'release', 'Release'

    variant = models.ForeignKey(ProductVariant, on_delete=models.RESTRICT, related_name='inventory_movements')
    change_qty = models.IntegerField()
    reason = models.CharField(max_length=20, choices=Reason.choices)
    order = models.ForeignKey(Order, on_delete=models.SET_NULL, null=True, blank=True, related_name='inventory_movements')
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='inventory_movements')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at',)


class InstallmentPlan(models.Model):
    order = models.OneToOneField(Order, on_delete=models.CASCADE, related_name='installment_plan')
    months = models.PositiveSmallIntegerField()
    monthly_amount = models.PositiveBigIntegerField()
    partner = models.CharField(max_length=60, blank=True)
    status = models.CharField(max_length=30, default='pending')

# Create your models here.
