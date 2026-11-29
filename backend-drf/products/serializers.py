from rest_framework import serializers

from .models import Product, ProductRating


class ProductSerializer(serializers.ModelSerializer):
    images = serializers.SerializerMethodField()
    average_rating = serializers.SerializerMethodField()
    rating_count = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = "__all__"

    def get_images(self, product):
        local_image_urls = []
        if product.image:
            local_image_urls.append(product.image.url)
        local_image_urls.extend(
            gallery_image.image.url
            for gallery_image in product.gallery_images.all()
            if gallery_image.image
        )
        request = self.context.get("request")
        if request:
            local_image_urls = [
                request.build_absolute_uri(image_url)
                for image_url in local_image_urls
            ]
        return local_image_urls + product.external_images

    def get_average_rating(self, product):
        return getattr(product, "average_rating", None)

    def get_rating_count(self, product):
        return getattr(product, "rating_count", 0)


class ProductRatingInputSerializer(serializers.Serializer):
    rating = serializers.IntegerField(min_value=1, max_value=5)
    review = serializers.CharField(
        required=False,
        allow_blank=True,
        max_length=2000,
    )


class ProductReviewSerializer(serializers.ModelSerializer):
    user_name = serializers.SerializerMethodField()

    class Meta:
        model = ProductRating
        fields = ("id", "user_name", "rating", "review", "updated_at")

    def get_user_name(self, product_rating):
        return (
            product_rating.user.get_full_name().strip()
            or product_rating.user.username
        )