from django.contrib import admin

from .models import Category, Collection, Color, Favorite, Product, ProductImage, ProductRoom, ProductVariant, Review, RoomType


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1


class ProductVariantInline(admin.TabularInline):
    model = ProductVariant
    extra = 1


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    list_display = ('name', 'sku', 'base_price', 'status', 'is_featured', 'created_at')
    list_filter = ('status', 'is_featured', 'is_new', 'category')
    search_fields = ('name', 'sku', 'slug')
    prepopulated_fields = {'slug': ('name',)}
    inlines = (ProductVariantInline, ProductImageInline)


@admin.register(Category)
class CategoryAdmin(admin.ModelAdmin):
    list_display = ('name_uz', 'parent', 'sort_order', 'is_active')
    list_filter = ('is_active',)
    search_fields = ('name_uz', 'name_ru', 'slug')
    prepopulated_fields = {'slug': ('name_uz',)}


admin.site.register(Collection)
admin.site.register(RoomType)
admin.site.register(Color)
admin.site.register(ProductRoom)
admin.site.register(Favorite)


@admin.register(Review)
class ReviewAdmin(admin.ModelAdmin):
    list_display = ('product', 'user', 'rating', 'is_approved', 'created_at')
    list_filter = ('rating', 'is_approved')
    search_fields = ('product__name', 'user__phone', 'text')

# Register your models here.
