from django.contrib import admin

from .models import Banner, ConsultationRequest, PromoCode, Subscriber


@admin.register(Banner)
class BannerAdmin(admin.ModelAdmin):
    list_display = ('title', 'placement', 'sort_order', 'is_active', 'starts_at', 'ends_at')
    list_filter = ('placement', 'is_active')
    search_fields = ('title', 'kicker', 'subtitle')


@admin.register(PromoCode)
class PromoCodeAdmin(admin.ModelAdmin):
    list_display = ('code', 'type', 'value', 'used_count', 'max_uses', 'is_active')
    list_filter = ('type', 'is_active')
    search_fields = ('code',)


@admin.register(ConsultationRequest)
class ConsultationRequestAdmin(admin.ModelAdmin):
    list_display = ('name', 'phone', 'type', 'status', 'preferred_at', 'created_at')
    list_filter = ('type', 'status')
    search_fields = ('name', 'phone')


@admin.register(Subscriber)
class SubscriberAdmin(admin.ModelAdmin):
    list_display = ('contact', 'source', 'created_at')
    search_fields = ('contact',)

# Register your models here.
