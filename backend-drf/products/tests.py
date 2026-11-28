from io import BytesIO
from pathlib import Path

from django.conf import settings
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import TestCase
from PIL import Image

from .admin import ProductAdminForm
from .models import Product, ProductImage
from .serializers import ProductSerializer


class ProductImageResizeTests(TestCase):
    def test_demo_catalog_has_products_and_local_images_for_every_category(self):
        categories = (
            "fashion",
            "jewellery",
            "home-decor",
            "kitchen",
            "gadgets",
            "electronics",
        )

        for category in categories:
            with self.subTest(category=category):
                self.assertGreaterEqual(
                    Product.objects.filter(category=category).count(),
                    3,
                )

        demo_products = Product.objects.filter(
            image__startswith="products/ai-catalog/"
        )
        self.assertEqual(demo_products.count(), 18)
        for product in demo_products:
            self.assertTrue(
                (Path(settings.MEDIA_ROOT) / product.image.name).is_file(),
                product.image.name,
            )

    def upload_image(self, name, size):
        image_buffer = BytesIO()
        Image.new("RGB", size, color="red").save(image_buffer, format="JPEG")
        return SimpleUploadedFile(
            name,
            image_buffer.getvalue(),
            content_type="image/jpeg",
        )

    def test_large_image_is_resized_without_changing_aspect_ratio(self):
        product = Product.objects.create(
            name="Large image product",
            price="10.00",
            stock=1,
            image=self.upload_image("large.jpg", (1600, 800)),
        )
        self.addCleanup(product.image.delete, save=False)

        with product.image.open("rb") as uploaded_image:
            with Image.open(uploaded_image) as image:
                self.assertEqual(image.size, (800, 400))

    def test_smaller_image_is_not_upscaled(self):
        product = Product.objects.create(
            name="Small image product",
            price="10.00",
            stock=1,
            image=self.upload_image("small.jpg", (400, 200)),
        )
        self.addCleanup(product.image.delete, save=False)

        with product.image.open("rb") as uploaded_image:
            with Image.open(uploaded_image) as image:
                self.assertEqual(image.size, (400, 200))

    def test_gallery_images_are_returned_with_the_primary_image(self):
        product = Product.objects.create(
            name="Gallery product",
            price="10.00",
            stock=1,
            image=self.upload_image("primary.jpg", (400, 200)),
        )
        gallery_image = ProductImage.objects.create(
            product=product,
            image=self.upload_image("gallery.jpg", (400, 200)),
        )
        self.addCleanup(product.image.delete, save=False)
        self.addCleanup(gallery_image.image.delete, save=False)

        self.assertEqual(len(ProductSerializer(product).data["images"]), 2)

    def test_admin_option_fields_are_checkboxes_and_save_selected_values(self):
        form = ProductAdminForm(
            data={
                "name": "Fabric product",
                "description": "",
                "sizes": ["M", "L"],
                "colors": ["Blue", "Black"],
                "price": "10.00",
                "stock": 1,
                "tax_percent": "0.00",
                "is_active": True,
            }
        )

        self.assertTrue(form.is_valid(), form.errors)
        product = form.save()
        self.assertEqual(product.sizes, ["M", "L"])
        self.assertEqual(product.colors, ["Blue", "Black"])

    def test_admin_subcategory_dropdown_tracks_category_and_audience(self):
        form = ProductAdminForm(
            data={
                "name": "Women's jeans",
                "description": "",
                "category": "fashion",
                "audience": "women",
                "subcategory": "Jeans",
                "sizes": [],
                "colors": [],
                "price": "30.00",
                "stock": 2,
                "tax_percent": "0.00",
                "is_active": True,
            }
        )

        self.assertIn(("Jeans", "Jeans"), form.fields["subcategory"].choices)
        self.assertNotIn(
            ("Cookware", "Cookware"),
            form.fields["subcategory"].choices,
        )
        self.assertTrue(form.is_valid(), form.errors)

    def test_admin_rejects_subcategory_from_another_category(self):
        form = ProductAdminForm(
            data={
                "name": "Invalid product",
                "description": "",
                "category": "fashion",
                "audience": "women",
                "subcategory": "Cookware",
                "sizes": [],
                "colors": [],
                "price": "30.00",
                "stock": 2,
                "tax_percent": "0.00",
                "is_active": True,
            }
        )

        self.assertFalse(form.is_valid())
        self.assertIn("subcategory", form.errors)

    def test_product_categories_are_returned_by_the_product_api_serializer(self):
        product = Product.objects.create(
            name="Women's jeans",
            price="30.00",
            stock=2,
            category="fashion",
            audience="women",
            subcategory="jeans",
        )

        serialized_product = ProductSerializer(product).data
        self.assertEqual(serialized_product["category"], "fashion")
        self.assertEqual(serialized_product["audience"], "women")
        self.assertEqual(serialized_product["subcategory"], "jeans")
