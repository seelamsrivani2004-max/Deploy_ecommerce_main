from rest_framework import serializers
from .models import Product


class ProductSerializer(serializers.ModelSerializer):
    images = serializers.SerializerMethodField()

    class Meta:
        model = Product
        fields = "__all__"

    def get_images(self, product):
        image_urls = []
        if product.image:
            image_urls.append(product.image.url)
        image_urls.extend(
            gallery_image.image.url
            for gallery_image in product.gallery_images.all()
            if gallery_image.image
        )
        request = self.context.get("request")
        if request:
            return [request.build_absolute_uri(image_url) for image_url in image_urls]
        return image_urls