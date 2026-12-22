from django.contrib import admin

from .models import AuditLog


@admin.register(AuditLog)
class AuditLogAdmin(admin.ModelAdmin):
    list_display = ('user', 'action', 'entity', 'entity_id', 'created_at')
    list_filter = ('action', 'entity')
    search_fields = ('user__phone', 'action', 'entity')
    readonly_fields = ('created_at',)

# Register your models here.
