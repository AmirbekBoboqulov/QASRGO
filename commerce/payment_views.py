import hashlib
import json
import time
from decimal import Decimal, InvalidOperation
from functools import wraps

from django.conf import settings
from django.db import transaction
from django.http import JsonResponse
from django.utils import timezone
from django.views.decorators.csrf import csrf_exempt
from django.views.decorators.http import require_POST

from .models import Order, Payment


def click_response(data):
    return JsonResponse(data)


def click_signature_valid(data, complete=False):
    fields = [
        data.get('click_trans_id', ''),
        settings.CLICK_SERVICE_ID,
        settings.CLICK_SECRET_KEY,
        data.get('merchant_trans_id', ''),
    ]
    if complete:
        fields.append(data.get('merchant_prepare_id', ''))
    fields.extend([data.get('amount', ''), data.get('action', ''), data.get('sign_time', '')])
    digest = hashlib.md5(''.join(str(value) for value in fields).encode()).hexdigest()
    return bool(settings.CLICK_SECRET_KEY) and digest == data.get('sign_string', '')


def get_order(order_number):
    return Order.objects.select_for_update().filter(number=order_number).first()


@csrf_exempt
@require_POST
@transaction.atomic
def click_prepare(request):
    data = request.POST
    if not click_signature_valid(data):
        return click_response({'error': -1, 'error_note': 'Invalid signature'})
    try:
        amount = Decimal(data.get('amount', '0'))
    except InvalidOperation:
        return click_response({'error': -2, 'error_note': 'Invalid amount'})
    order = get_order(data.get('merchant_trans_id', ''))
    if not order:
        return click_response({'error': -5, 'error_note': 'Order not found'})
    if amount != Decimal(order.total):
        return click_response({'error': -2, 'error_note': 'Invalid amount'})
    if order.payment_status == Order.PaymentStatus.PAID:
        return click_response({'error': -4, 'error_note': 'Already paid'})

    payment, _ = Payment.objects.get_or_create(
        provider=Payment.Provider.CLICK,
        provider_txn_id=data.get('click_trans_id'),
        defaults={
            'order': order,
            'amount': order.total,
            'raw_payload': dict(data),
        },
    )
    if payment.order_id != order.id or payment.amount != order.total:
        return click_response({'error': -2, 'error_note': 'Payment mismatch'})
    if not payment.provider_prepare_id:
        payment.provider_prepare_id = str(payment.id)
        payment.raw_payload = dict(data)
        payment.save(update_fields=['provider_prepare_id', 'raw_payload', 'updated_at'])
    return click_response({
        'click_trans_id': data.get('click_trans_id'),
        'merchant_trans_id': order.number,
        'merchant_prepare_id': payment.provider_prepare_id,
        'error': 0,
        'error_note': 'Success',
    })


@csrf_exempt
@require_POST
@transaction.atomic
def click_complete(request):
    data = request.POST
    if not click_signature_valid(data, complete=True):
        return click_response({'error': -1, 'error_note': 'Invalid signature'})
    payment = Payment.objects.select_for_update().filter(
        provider=Payment.Provider.CLICK,
        provider_txn_id=data.get('click_trans_id'),
    ).select_related('order').first()
    if not payment:
        return click_response({'error': -5, 'error_note': 'Payment not found'})
    if payment.provider_prepare_id != data.get('merchant_prepare_id'):
        return click_response({'error': -6, 'error_note': 'Invalid prepare id'})
    if payment.status == Payment.Status.PAID:
        return click_response({'click_trans_id': data.get('click_trans_id'), 'merchant_trans_id': payment.order.number, 'merchant_confirm_id': payment.id, 'error': -4, 'error_note': 'Already paid'})

    click_error = int(data.get('error', '0'))
    if click_error != 0:
        payment.status = Payment.Status.FAILED
        payment.raw_payload = dict(data)
        payment.save(update_fields=['status', 'raw_payload', 'updated_at'])
        payment.order.payment_status = Order.PaymentStatus.FAILED
        payment.order.save(update_fields=['payment_status', 'updated_at'])
        return click_response({'click_trans_id': data.get('click_trans_id'), 'merchant_trans_id': payment.order.number, 'merchant_confirm_id': payment.id, 'error': 0, 'error_note': 'Success'})

    payment.status = Payment.Status.PAID
    payment.provider_state = 2
    payment.paid_at = timezone.now()
    payment.raw_payload = dict(data)
    payment.save(update_fields=['status', 'provider_state', 'paid_at', 'raw_payload', 'updated_at'])
    order = payment.order
    order.payment_status = Order.PaymentStatus.PAID
    order.save(update_fields=['payment_status', 'updated_at'])
    return click_response({'click_trans_id': data.get('click_trans_id'), 'merchant_trans_id': order.number, 'merchant_confirm_id': payment.id, 'error': 0, 'error_note': 'Success'})


def payme_error(code, message, data=None):
    error = {'code': code, 'message': {'uz': message, 'ru': message, 'en': message}}
    if data:
        error['data'] = data
    return JsonResponse({'error': error})


def payme_auth(view):
    @wraps(view)
    def wrapped(request, *args, **kwargs):
        if not settings.PAYME_KEY:
            return payme_error(-32504, 'Payme is not configured')
        auth = request.headers.get('Authorization', '')
        if not auth.startswith('Basic '):
            return payme_error(-32504, 'Insufficient privileges')
        try:
            import base64
            username, password = base64.b64decode(auth[6:]).decode().split(':', 1)
        except (ValueError, UnicodeDecodeError):
            return payme_error(-32504, 'Insufficient privileges')
        if username != 'Paycom' or password != settings.PAYME_KEY:
            return payme_error(-32504, 'Insufficient privileges')
        return view(request, *args, **kwargs)
    return wrapped


def payme_params(request):
    try:
        return json.loads(request.body.decode() or '{}')
    except (json.JSONDecodeError, UnicodeDecodeError):
        return None


def payme_account_order(params):
    account = params.get('account') or {}
    number = account.get('order') or account.get('order_number') or account.get('invoice_id')
    return Order.objects.filter(number=number).first()


@csrf_exempt
@require_POST
@payme_auth
@transaction.atomic
def payme_endpoint(request):
    payload = payme_params(request)
    if not payload or 'method' not in payload or 'params' not in payload:
        return payme_error(-32600, 'Invalid request')
    method = payload['method']
    params = payload['params']

    if method == 'CheckPerformTransaction':
        order = payme_account_order(params)
        if not order or int(params.get('amount', 0)) != order.total * 100:
            return payme_error(-31001, 'Invalid amount')
        if order.payment_status == Order.PaymentStatus.PAID:
            return payme_error(-31008, 'Order is already paid')
        return JsonResponse({'result': {'allow': True}})

    if method == 'CreateTransaction':
        order = payme_account_order(params)
        amount = int(params.get('amount', 0))
        transaction_id = params.get('id')
        if not order or amount != order.total * 100:
            return payme_error(-31001, 'Invalid amount')
        payment = Payment.objects.select_for_update().filter(provider=Payment.Provider.PAYME, provider_txn_id=transaction_id).first()
        if payment:
            if payment.order_id != order.id or payment.amount != order.total:
                return payme_error(-31008, 'Transaction mismatch')
        else:
            payment = Payment.objects.create(
                order=order,
                provider=Payment.Provider.PAYME,
                provider_txn_id=transaction_id,
                amount=order.total,
                provider_state=1,
                raw_payload=payload,
            )
        return JsonResponse({'result': {'create_time': int(time.time() * 1000), 'transaction': str(payment.id), 'state': payment.provider_state}})

    if method == 'PerformTransaction':
        payment = Payment.objects.select_for_update().filter(provider=Payment.Provider.PAYME, provider_txn_id=params.get('id')).select_related('order').first()
        if not payment:
            return payme_error(-31003, 'Transaction not found')
        if payment.status != Payment.Status.PAID:
            payment.status = Payment.Status.PAID
            payment.provider_state = 2
            payment.paid_at = timezone.now()
            payment.save(update_fields=['status', 'provider_state', 'paid_at', 'updated_at'])
            payment.order.payment_status = Order.PaymentStatus.PAID
            payment.order.save(update_fields=['payment_status', 'updated_at'])
        return JsonResponse({'result': {'transaction': str(payment.id), 'perform_time': int((payment.paid_at or timezone.now()).timestamp() * 1000), 'state': 2}})

    if method == 'CancelTransaction':
        payment = Payment.objects.select_for_update().filter(provider=Payment.Provider.PAYME, provider_txn_id=params.get('id')).select_related('order').first()
        if not payment:
            return payme_error(-31003, 'Transaction not found')
        if payment.order.status == Order.Status.DELIVERED:
            return payme_error(-31007, 'Order is completed')
        payment.status = Payment.Status.REFUNDED if payment.status == Payment.Status.PAID else Payment.Status.FAILED
        payment.provider_state = -2 if payment.status == Payment.Status.REFUNDED else -1
        payment.save(update_fields=['status', 'provider_state', 'updated_at'])
        payment.order.payment_status = Order.PaymentStatus.REFUNDED if payment.status == Payment.Status.REFUNDED else Order.PaymentStatus.FAILED
        payment.order.save(update_fields=['payment_status', 'updated_at'])
        return JsonResponse({'result': {'transaction': str(payment.id), 'cancel_time': int(time.time() * 1000), 'state': payment.provider_state}})

    if method == 'CheckTransaction':
        payment = Payment.objects.filter(provider=Payment.Provider.PAYME, provider_txn_id=params.get('id')).first()
        if not payment:
            return payme_error(-31003, 'Transaction not found')
        return JsonResponse({'result': {'create_time': int(payment.created_at.timestamp() * 1000), 'perform_time': int(payment.paid_at.timestamp() * 1000) if payment.paid_at else 0, 'cancel_time': 0, 'transaction': str(payment.id), 'state': payment.provider_state}})

    return payme_error(-32601, 'Method not found', method)
