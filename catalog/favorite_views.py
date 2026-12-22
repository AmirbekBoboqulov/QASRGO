from rest_framework import status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from .favorite_serializers import FavoriteSerializer
from .models import Favorite, Product


class FavoriteListView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        favorites = Favorite.objects.filter(user=request.user).select_related('product__category').prefetch_related('product__images', 'product__variants')
        return Response(FavoriteSerializer(favorites, many=True, context={'request': request}).data)


class FavoriteToggleView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, product_id):
        product = Product.objects.filter(id=product_id, status=Product.Status.ACTIVE).first()
        if not product:
            return Response({'detail': 'Product not found.'}, status=404)
        favorite, created = Favorite.objects.get_or_create(user=request.user, product=product)
        if not created:
            favorite.delete()
        return Response({'is_favorite': created}, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)
