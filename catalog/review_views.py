from rest_framework import status
from rest_framework.permissions import AllowAny, IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from commerce.models import OrderItem

from .models import Product, Review
from .review_serializers import ReviewSerializer


class ProductReviewListCreateView(APIView):
    def get_permissions(self):
        return [IsAuthenticated()] if self.request.method == 'POST' else [AllowAny()]

    def get_product(self, slug):
        return Product.objects.filter(slug=slug, status=Product.Status.ACTIVE).first()

    def get(self, request, slug):
        product = self.get_product(slug)
        if not product:
            return Response({'detail': 'Product not found.'}, status=404)
        reviews = Review.objects.filter(product=product, is_approved=True).select_related('user')
        return Response(ReviewSerializer(reviews, many=True).data)

    def post(self, request, slug):
        product = self.get_product(slug)
        if not product:
            return Response({'detail': 'Product not found.'}, status=404)
        order_item = OrderItem.objects.filter(
            order__user=request.user,
            variant__product=product,
            order__status__in=('preparing', 'shipping', 'delivered'),
        ).select_related('order').first()
        if not order_item:
            return Response({'detail': 'Only customers who purchased this product can review it.'}, status=403)
        if Review.objects.filter(user=request.user, order_item=order_item).exists():
            return Response({'detail': 'You have already reviewed this purchase.'}, status=400)
        serializer = ReviewSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        review = serializer.save(product=product, user=request.user, order_item=order_item)
        return Response(ReviewSerializer(review).data, status=status.HTTP_201_CREATED)
