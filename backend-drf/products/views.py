from django.db.models import Avg, Count
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from orders.models import OrderItem
from .models import Product, ProductRating
from .serializers import ProductRatingInputSerializer, ProductSerializer


def products_with_ratings():
    return Product.objects.filter(is_active=True).annotate(
        average_rating=Avg("ratings__rating"),
        rating_count=Count("ratings"),
    )


class ProductListView(generics.ListAPIView):
    queryset = products_with_ratings()
    serializer_class = ProductSerializer


class ProductDetailView(generics.RetrieveAPIView):
    queryset = products_with_ratings()
    serializer_class = ProductSerializer


class MyProductRatingsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        purchased_product_ids = list(
            OrderItem.objects.filter(order__user=request.user)
            .order_by("product_id")
            .values_list("product_id", flat=True)
            .distinct()
        )
        ratings = dict(
            ProductRating.objects.filter(
                user=request.user,
                product_id__in=purchased_product_ids,
            ).values_list("product_id", "rating")
        )
        return Response(
            [
                {"product_id": product_id, "rating": ratings.get(product_id)}
                for product_id in purchased_product_ids
            ]
        )


class ProductRatingView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request, product_id):
        product = get_object_or_404(Product, pk=product_id)
        if not OrderItem.objects.filter(
            order__user=request.user,
            product=product,
        ).exists():
            return Response(
                {"detail": "You can rate only products you have ordered."},
                status=status.HTTP_403_FORBIDDEN,
            )

        serializer = ProductRatingInputSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        rating, created = ProductRating.objects.update_or_create(
            user=request.user,
            product=product,
            defaults={"rating": serializer.validated_data["rating"]},
        )
        aggregate = ProductRating.objects.filter(product=product).aggregate(
            average_rating=Avg("rating"),
            rating_count=Count("id"),
        )
        return Response(
            {
                "product_id": product.id,
                "rating": rating.rating,
                "average_rating": aggregate["average_rating"],
                "rating_count": aggregate["rating_count"],
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )