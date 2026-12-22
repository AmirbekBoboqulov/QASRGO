from django.contrib import admin
from django.contrib.auth.admin import UserAdmin

from .models import Address, Notification, OtpCode, User


@admin.register(User)
class QasrgoUserAdmin(UserAdmin):
    ordering = ('-created_at',)
    list_display = ('phone', 'full_name', 'role', 'is_active', 'created_at')
    list_filter = ('role', 'is_active', 'is_staff')
    search_fields = ('phone', 'full_name', 'email')
    fieldsets = (
        (None, {'fields': ('phone', 'password')}),
        ('Personal info', {'fields': ('full_name', 'email', 'avatar_url')}),
        ('Permissions', {'fields': ('role', 'is_active', 'is_staff', 'is_superuser', 'groups', 'user_permissions')}),
        ('Dates', {'fields': ('last_login', 'created_at', 'updated_at')}),
    )
    add_fieldsets = (
        (None, {'classes': ('wide',), 'fields': ('phone', 'full_name', 'password1', 'password2', 'role')}),
    )
    readonly_fields = ('created_at', 'updated_at', 'last_login')


admin.site.register(Address)
admin.site.register(OtpCode)
admin.site.register(Notification)

# Register your models here.
