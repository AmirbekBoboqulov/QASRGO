from django.conf import settings
from django.db import models
from django.utils import timezone


class Banner(models.Model):
    class Placement(models.TextChoices):
        WEB_HERO = 'web_hero', 'Web hero'
        APP_HERO = 'app_hero', 'App hero'
        WEB_PROMO = 'web_promo', 'Web promo'

    title = models.CharField(max_length=160)
    subtitle = models.TextField(blank=True)
    kicker = models.CharField(max_length=60, blank=True)
    image = models.ImageField(upload_to='content/banners/')
    link_url = models.TextField(blank=True)
    placement = models.CharField(max_length=20, choices=Placement.choices)
    sort_order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)

    class Meta:
        ordering = ('sort_order', '-id')

    @property
    def is_live(self):
        now = timezone.now()
        return self.is_active and (not self.starts_at or self.starts_at <= now) and (not self.ends_at or self.ends_at >= now)


class PromoCode(models.Model):
    class DiscountType(models.TextChoices):
        PERCENT = 'percent', 'Percent'
        FIXED = 'fixed', 'Fixed amount'

    code = models.CharField(max_length=30, unique=True)
    type = models.CharField(max_length=10, choices=DiscountType.choices)
    value = models.PositiveBigIntegerField()
    min_order = models.PositiveBigIntegerField(null=True, blank=True)
    max_uses = models.PositiveIntegerField(null=True, blank=True)
    used_count = models.PositiveIntegerField(default=0)
    starts_at = models.DateTimeField(null=True, blank=True)
    ends_at = models.DateTimeField(null=True, blank=True)
    is_active = models.BooleanField(default=True)

    def clean_code(self):
        return self.code.strip().upper()

    def is_valid_for(self, subtotal):
        now = timezone.now()
        if not self.is_active:
            return False
        if self.starts_at and self.starts_at > now:
            return False
        if self.ends_at and self.ends_at < now:
            return False
        if self.max_uses is not None and self.used_count >= self.max_uses:
            return False
        return not self.min_order or subtotal >= self.min_order

    def calculate_discount(self, subtotal):
        if not self.is_valid_for(subtotal):
            return 0
        if self.type == self.DiscountType.PERCENT:
            return min(subtotal, subtotal * self.value // 100)
        return min(subtotal, self.value)

    def __str__(self):
        return self.code


class ConsultationRequest(models.Model):
    class RequestType(models.TextChoices):
        SHOWROOM = 'showroom', 'Showroom'
        DESIGNER = 'designer', 'Designer'

    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='consultation_requests')
    product = models.ForeignKey('catalog.Product', on_delete=models.SET_NULL, null=True, blank=True, related_name='consultation_requests')
    type = models.CharField(max_length=20, choices=RequestType.choices)
    name = models.CharField(max_length=120)
    phone = models.CharField(max_length=20)
    preferred_at = models.DateTimeField(null=True, blank=True)
    status = models.CharField(max_length=30, default='new')
    assigned_to = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='assigned_consultations')
    created_at = models.DateTimeField(auto_now_add=True)


class Subscriber(models.Model):
    contact = models.CharField(max_length=160, unique=True)
    source = models.CharField(max_length=30, blank=True)
    created_at = models.DateTimeField(auto_now_add=True)

# Create your models here.
