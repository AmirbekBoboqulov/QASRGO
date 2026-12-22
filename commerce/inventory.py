from django.core.exceptions import ValidationError
from django.db import transaction

from .models import InventoryMovement, Order


@transaction.atomic
def reserve_order_stock(order, actor=None):
    movements = []
    for item in order.items.select_related('variant').all():
        variant = type(item.variant).objects.select_for_update().get(pk=item.variant_id)
        if variant.stock_qty < item.qty:
            raise ValidationError(f'Not enough stock for {item.product_name}.')
        variant.stock_qty -= item.qty
        variant.save(update_fields=('stock_qty',))
        movements.append(InventoryMovement(
            variant=variant,
            change_qty=-item.qty,
            reason=InventoryMovement.Reason.RESERVE,
            order=order,
            created_by=actor,
        ))
    InventoryMovement.objects.bulk_create(movements)


@transaction.atomic
def release_order_stock(order, actor=None):
    if not order.inventory_movements.filter(reason=InventoryMovement.Reason.RESERVE).exists():
        return
    if order.inventory_movements.filter(reason=InventoryMovement.Reason.RELEASE).exists():
        return
    movements = []
    for item in order.items.select_related('variant').all():
        variant = type(item.variant).objects.select_for_update().get(pk=item.variant_id)
        variant.stock_qty += item.qty
        variant.save(update_fields=('stock_qty',))
        movements.append(InventoryMovement(
            variant=variant,
            change_qty=item.qty,
            reason=InventoryMovement.Reason.RELEASE,
            order=order,
            created_by=actor,
        ))
    InventoryMovement.objects.bulk_create(movements)
