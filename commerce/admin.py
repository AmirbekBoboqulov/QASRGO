from django.contrib import admin

from .models import Cart, CartItem, InstallmentPlan, InventoryMovement, Order, OrderItem, OrderStatusHistory, Payment


class CartItemInline(admin.TabularInline):
    model = CartItem
    extra = 0


@admin.register(Cart)
class CartAdmin(admin.ModelAdmin):
    list_display = ('id', 'user', 'session_id', 'promo_code', 'updated_at')
    search_fields = ('user__phone', 'session_id')
    inlines = (CartItemInline,)


class OrderItemInline(admin.TabularInline):
    model = OrderItem
    extra = 0
    readonly_fields = ('product_name', 'color_name', 'size_label', 'unit_price', 'qty', 'line_total')


@admin.register(Order)
class OrderAdmin(admin.ModelAdmin):
    list_display = ('number', 'user', 'status', 'payment_method', 'payment_status', 'total', 'created_at')
    list_filter = ('status', 'payment_method', 'payment_status')
    search_fields = ('number', 'user__phone', 'user__full_name')
    readonly_fields = ('number', 'subtotal', 'discount', 'delivery_fee', 'total', 'created_at', 'updated_at')
    inlines = (OrderItemInline,)


admin.site.register(OrderStatusHistory)


@admin.register(Payment)
class PaymentAdmin(admin.ModelAdmin):
    list_display = ('provider', 'provider_txn_id', 'order', 'amount', 'status', 'paid_at', 'created_at')
    list_filter = ('provider', 'status')
    search_fields = ('provider_txn_id', 'provider_prepare_id', 'order__number')
    readonly_fields = ('raw_payload', 'created_at', 'updated_at')


@admin.register(InventoryMovement)
class InventoryMovementAdmin(admin.ModelAdmin):
    list_display = ('variant', 'change_qty', 'reason', 'order', 'created_by', 'created_at')
    list_filter = ('reason',)
    search_fields = ('variant__sku', 'order__number')
    readonly_fields = ('created_at',)


@admin.register(InstallmentPlan)
class InstallmentPlanAdmin(admin.ModelAdmin):
    list_display = ('order', 'months', 'monthly_amount', 'partner', 'status')
    list_filter = ('months', 'status')

# Register your models here.
