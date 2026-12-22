from django.conf import settings
from django.db import models


class Category(models.Model):
    parent = models.ForeignKey('self', on_delete=models.SET_NULL, null=True, blank=True, related_name='children')
    name_uz = models.CharField(max_length=120)
    name_ru = models.CharField(max_length=120, blank=True)
    slug = models.SlugField(max_length=140, unique=True)
    image = models.ImageField(upload_to='catalog/categories/', blank=True)
    sort_order = models.IntegerField(default=0)
    is_active = models.BooleanField(default=True)

    class Meta:
        ordering = ('sort_order', 'name_uz')
        verbose_name_plural = 'categories'

    def __str__(self):
        return self.name_uz


class Collection(models.Model):
    name = models.CharField(max_length=120)
    slug = models.SlugField(max_length=140, unique=True)
    description = models.TextField(blank=True)
    cover = models.ImageField(upload_to='catalog/collections/', blank=True)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return self.name


class RoomType(models.Model):
    name = models.CharField(max_length=80)
    slug = models.SlugField(max_length=100, unique=True)
    image = models.ImageField(upload_to='catalog/rooms/', blank=True)

    def __str__(self):
        return self.name


class Color(models.Model):
    name = models.CharField(max_length=60)
    hex = models.CharField(max_length=7)

    def __str__(self):
        return self.name


class Product(models.Model):
    class Status(models.TextChoices):
        DRAFT = 'draft', 'Draft'
        ACTIVE = 'active', 'Active'
        ARCHIVED = 'archived', 'Archived'

    category = models.ForeignKey(Category, on_delete=models.RESTRICT, null=True, blank=True, related_name='products')
    collection = models.ForeignKey(Collection, on_delete=models.SET_NULL, null=True, blank=True, related_name='products')
    name = models.CharField(max_length=160)
    slug = models.SlugField(max_length=180, unique=True)
    sku = models.CharField(max_length=40, unique=True)
    description = models.TextField(blank=True)
    material = models.CharField(max_length=120, blank=True)
    base_price = models.PositiveBigIntegerField()
    old_price = models.PositiveBigIntegerField(null=True, blank=True)
    status = models.CharField(max_length=20, choices=Status.choices, default=Status.DRAFT)
    is_new = models.BooleanField(default=False)
    is_featured = models.BooleanField(default=False)
    show_in_app = models.BooleanField(default=True)
    installment_allowed = models.BooleanField(default=True)
    width_cm = models.PositiveSmallIntegerField(null=True, blank=True)
    depth_cm = models.PositiveSmallIntegerField(null=True, blank=True)
    height_cm = models.PositiveSmallIntegerField(null=True, blank=True)
    created_by = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, blank=True, related_name='created_products')
    rooms = models.ManyToManyField(RoomType, through='ProductRoom', related_name='products')
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        ordering = ('-created_at',)
        indexes = [models.Index(fields=('status', 'category'))]

    def __str__(self):
        return self.name


class ProductVariant(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='variants')
    color = models.ForeignKey(Color, on_delete=models.RESTRICT, null=True, blank=True, related_name='variants')
    size_label = models.CharField(max_length=60)
    sku = models.CharField(max_length=50, unique=True)
    price = models.PositiveBigIntegerField()
    stock_qty = models.IntegerField(default=0)
    low_stock_threshold = models.IntegerField(default=3)
    is_active = models.BooleanField(default=True)

    def __str__(self):
        return f'{self.product.name} — {self.size_label}'


class ProductImage(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='images')
    variant = models.ForeignKey(ProductVariant, on_delete=models.SET_NULL, null=True, blank=True, related_name='images')
    image = models.ImageField(upload_to='catalog/products/')
    is_main = models.BooleanField(default=False)
    sort_order = models.IntegerField(default=0)

    class Meta:
        ordering = ('sort_order', 'id')


class ProductRoom(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE)
    room = models.ForeignKey(RoomType, on_delete=models.CASCADE)

    class Meta:
        constraints = [models.UniqueConstraint(fields=('product', 'room'), name='unique_product_room')]


class Favorite(models.Model):
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name='favorites')
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='favorites')
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        constraints = [models.UniqueConstraint(fields=('user', 'product'), name='unique_user_product_favorite')]
        ordering = ('-created_at',)


class Review(models.Model):
    product = models.ForeignKey(Product, on_delete=models.CASCADE, related_name='reviews')
    user = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.SET_NULL, null=True, related_name='reviews')
    order_item = models.ForeignKey('commerce.OrderItem', on_delete=models.SET_NULL, null=True, related_name='review')
    rating = models.PositiveSmallIntegerField()
    text = models.TextField(blank=True)
    is_approved = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ('-created_at',)
        constraints = [models.UniqueConstraint(fields=('user', 'order_item'), name='unique_user_order_item_review')]

    def clean(self):
        from django.core.exceptions import ValidationError
        if not 1 <= self.rating <= 5:
            raise ValidationError({'rating': 'Rating must be between 1 and 5.'})

# Create your models here.
