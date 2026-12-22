from rest_framework import serializers

from .models import Order, OrderItem


class OrderItemSerializer(serializers.ModelSerializer):
    class Meta:
        model = OrderItem
        fields = ('id', 'product_name', 'color_name', 'size_label', 'unit_price', 'qty', 'line_total')


class CheckoutSerializer(serializers.Serializer):
    address_id = serializers.IntegerField(required=False)
    payment_method = serializers.ChoiceField(choices=Order.PaymentMethod.choices)
    delivery_date = serializers.DateField(required=False)
    delivery_slot = serializers.CharField(max_length=20, required=False, allow_blank=True)
    comment = serializers.CharField(required=False, allow_blank=True)
    installment_months = serializers.ChoiceField(choices=(('6', '6 months'), ('12', '12 months')), required=False)


class OrderSerializer(serializers.ModelSerializer):
    items = OrderItemSerializer(many=True, read_only=True)
    status_history = serializers.SerializerMethodField()
    installment = serializers.SerializerMethodField()

    class Meta:
        model = Order
        fields = ('id', 'number', 'status', 'subtotal', 'discount', 'delivery_fee', 'total', 'payment_method',
                  'payment_status', 'delivery_date', 'delivery_slot', 'comment', 'items', 'status_history', 'installment', 'created_at')

    def get_status_history(self, obj):
        return [
            {'status': item.status, 'note': item.note, 'created_at': item.created_at}
            for item in obj.status_history.all()
        ]

    def get_installment(self, obj):
        if not hasattr(obj, 'installment_plan'):
            return None
        plan = obj.installment_plan
        return {'months': plan.months, 'monthly_amount': plan.monthly_amount, 'partner': plan.partner, 'status': plan.status}
