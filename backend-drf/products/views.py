from django.db.models import Avg, Count
from django.shortcuts import get_object_or_404
from rest_framework import generics, status
from rest_framework.permissions import IsAuthenticated
from rest_framework.response import Response
from rest_framework.views import APIView

from orders.models import OrderItem
from .models import Product, ProductRating
from .serializers import (
    ProductRatingInputSerializer,
    ProductReviewSerializer,
    ProductSerializer,
)


def products_with_ratings():
    return Product.objects.filter(is_active=True).annotate(
        average_rating=Avg("ratings__rating"),
        rating_count=Count("ratings"),
    )


class ProductListView(generics.ListAPIView):
    serializer_class = ProductSerializer

    def get_queryset(self):
        queryset = products_with_ratings()
        category = self.request.query_params.get("category")
        if category is not None:
            queryset = queryset.filter(category=category)
        return queryset


class ProductDetailView(generics.RetrieveAPIView):
    queryset = products_with_ratings()
    serializer_class = ProductSerializer


class ProductReviewsView(generics.ListAPIView):
    serializer_class = ProductReviewSerializer

    def get_queryset(self):
        product_id = self.kwargs["product_id"]
        get_object_or_404(Product, pk=product_id)
        return (
            ProductRating.objects.filter(product_id=product_id)
            .select_related("user")
            .order_by("-updated_at")
        )


class MyProductRatingsView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        purchased_product_ids = list(
            OrderItem.objects.filter(order__user=request.user)
            .order_by("product_id")
            .values_list("product_id", flat=True)
            .distinct()
        )
        ratings = {
            product_id: (rating, review)
            for product_id, rating, review in ProductRating.objects.filter(
                user=request.user,
                product_id__in=purchased_product_ids,
            ).values_list("product_id", "rating", "review")
        }
        return Response(
            [
                {
                    "product_id": product_id,
                    "rating": ratings[product_id][0]
                    if product_id in ratings
                    else None,
                    "review": ratings[product_id][1]
                    if product_id in ratings
                    else "",
                }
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
        defaults = {"rating": serializer.validated_data["rating"]}
        if "review" in serializer.validated_data:
            defaults["review"] = serializer.validated_data["review"]
        rating, created = ProductRating.objects.update_or_create(
            user=request.user,
            product=product,
            defaults=defaults,
        )
        aggregate = ProductRating.objects.filter(product=product).aggregate(
            average_rating=Avg("rating"),
            rating_count=Count("id"),
        )
        return Response(
            {
                "product_id": product.id,
                "id": rating.id,
                "rating": rating.rating,
                "review": rating.review,
                "user_name": rating.user.get_full_name().strip()
                or rating.user.username,
                "updated_at": rating.updated_at,
                "average_rating": aggregate["average_rating"],
                "rating_count": aggregate["rating_count"],
            },
            status=status.HTTP_201_CREATED if created else status.HTTP_200_OK,
        )