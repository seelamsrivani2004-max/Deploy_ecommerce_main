from decimal import Decimal
from io import BytesIO
from pathlib import Path
from unittest.mock import patch

import pytest
from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import CommandError
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import SimpleTestCase, TestCase, override_settings
from PIL import Image
from rest_framework.test import APIClient

from orders.models import Order, OrderItem
from .admin import ProductAdminForm
from .currency import usd_to_inr
from .integrations.dummyjson import DUMMYJSON_CATEGORY_MAP
from .models import CATEGORY_CHOICES, Product, ProductImage, ProductRating
from .serializers import ProductSerializer
from .taxonomy import get_subcategory_choices


class CurrencyConversionTests(SimpleTestCase):
    @override_settings(USD_TO_INR_RATE=Decimal("1"))
    def test_usd_to_inr_rounds_half_up_to_paise(self):
        self.assertEqual(
            usd_to_inr(Decimal("1.005")),
            Decimal("1.01"),
        )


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

    @pytest.mark.usefixtures("temporary_media_root")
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

    @pytest.mark.usefixtures("temporary_media_root")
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

    @pytest.mark.usefixtures("temporary_media_root")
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

        invalid_options_form = ProductAdminForm(
            data={
                "name": "Invalid options product",
                "description": "",
                "sizes": ["XXXL"],
                "colors": ["Orange"],
                "price": "10.00",
                "stock": 1,
                "tax_percent": "0.00",
                "is_active": True,
            }
        )
        self.assertFalse(invalid_options_form.is_valid())
        self.assertIn("sizes", invalid_options_form.errors)
        self.assertIn("colors", invalid_options_form.errors)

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

        inactive_product = Product.objects.create(
            name="Inactive product",
            price="15.00",
            stock=1,
            is_active=False,
        )
        product_list = APIClient().get("/api/v1/products/")
        self.assertEqual(product_list.status_code, 200)
        listed_product_ids = {item["id"] for item in product_list.data}
        self.assertIn(product.id, listed_product_ids)
        self.assertNotIn(inactive_product.id, listed_product_ids)
        self.assertEqual(
            APIClient().get(f"/api/v1/products/{product.id}/").status_code,
            200,
        )
        self.assertEqual(
            APIClient().get(
                f"/api/v1/products/{inactive_product.id}/"
            ).status_code,
            404,
        )

    @patch("products.management.commands.sync_dummyjson_products.fetch_all_products")
    def test_dummyjson_sync_upserts_products_and_exposes_remote_images(
        self,
        fetch_products,
    ):
        fetch_products.return_value = [
            {
                "id": 501,
                "title": "Laptop Test Product",
                "description": "Imported from DummyJSON.",
                "brand": "Sample brand",
                "price": 36999.99,
                "stock": 7,
                "category": "laptops",
                "images": [
                    "https://cdn.dummyjson.com/product-images/laptops/sample.webp"
                ],
            }
        ]

        call_command("sync_dummyjson_products")
        product = Product.objects.get(
            external_source="dummyjson",
            external_id=501,
        )
        self.assertEqual(product.category, "electronics")
        self.assertEqual(product.subcategory, "Laptops")
        self.assertEqual(
            product.price,
            usd_to_inr(Decimal("36999.99")),
        )
        self.assertEqual(
            ProductSerializer(product).data["images"],
            ["https://cdn.dummyjson.com/product-images/laptops/sample.webp"],
        )

        fetch_products.return_value[0]["price"] = 149.99
        call_command("sync_dummyjson_products")
        self.assertEqual(
            Product.objects.filter(
                external_source="dummyjson",
                external_id=501,
            ).count(),
            1,
        )
        product.refresh_from_db()
        self.assertEqual(product.price, usd_to_inr(Decimal("149.99")))

    def test_dummyjson_category_map_covers_the_current_api_categories(self):
        expected_categories = {
            "beauty",
            "fragrances",
            "furniture",
            "groceries",
            "home-decoration",
            "kitchen-accessories",
            "laptops",
            "mens-shirts",
            "mens-shoes",
            "mens-watches",
            "mobile-accessories",
            "motorcycle",
            "skin-care",
            "smartphones",
            "sports-accessories",
            "sunglasses",
            "tablets",
            "tops",
            "vehicle",
            "womens-bags",
            "womens-dresses",
            "womens-jewellery",
            "womens-shoes",
            "womens-watches",
        }
        self.assertEqual(set(DUMMYJSON_CATEGORY_MAP), expected_categories)
        store_categories = dict(CATEGORY_CHOICES)
        for category, audience, subcategory in DUMMYJSON_CATEGORY_MAP.values():
            with self.subTest(category=category, subcategory=subcategory):
                self.assertIn(category, store_categories)
                self.assertIn(
                    (subcategory, subcategory),
                    get_subcategory_choices(category, audience),
                )

    def test_dummyjson_sync_rejects_non_dummyjson_image_hosts(self):
        from products.management.commands.sync_dummyjson_products import Command

        with self.assertRaises(CommandError):
            Command().prepare_product(
                {
                    "id": 502,
                    "title": "Untrusted image",
                    "price": 10,
                    "stock": 1,
                    "category": "laptops",
                    "images": ["https://example.com/image.jpg"],
                }
            )


class ProductRatingAPITests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="rating-customer",
            email="rating-customer@example.com",
            password="CustomerPassword123!",
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)
        self.product = Product.objects.create(
            name="Rating test product",
            price="250.00",
            stock=5,
            category="gadgets",
            subcategory="smartphones",
        )

    def create_purchase(self):
        order = Order.objects.create(
            user=self.user,
            subtotal="250.00",
            tax_amount="0.00",
            grand_total="250.00",
            status="CONFIRMED",
        )
        return OrderItem.objects.create(
            order=order,
            product=self.product,
            quantity=1,
            price="250.00",
            total_price="250.00",
        )

    def test_only_buyers_can_rate_and_can_update_their_rating(self):
        url = f"/api/v1/products/{self.product.id}/rating/"
        rejected = self.client.post(url, {"rating": 5}, format="json")
        self.assertEqual(rejected.status_code, 403)

        self.create_purchase()
        unrated = self.client.get("/api/v1/products/my-ratings/")
        self.assertEqual(
            unrated.data,
            [
                {
                    "product_id": self.product.id,
                    "rating": None,
                    "review": "",
                }
            ],
        )

        created = self.client.post(
            url,
            {"rating": 5, "review": "Excellent quality."},
            format="json",
        )
        self.assertEqual(created.status_code, 201)
        self.assertEqual(ProductRating.objects.count(), 1)
        reviews = self.client.get(
            f"/api/v1/products/{self.product.id}/reviews/"
        ).data
        self.assertEqual(len(reviews), 1)
        self.assertEqual(
            {
                "user_name": reviews[0]["user_name"],
                "rating": reviews[0]["rating"],
                "review": reviews[0]["review"],
            },
            {
                "user_name": "rating-customer",
                "rating": 5,
                "review": "Excellent quality.",
            },
        )

        updated = self.client.post(
            url,
            {"rating": 3, "review": "Still happy with it."},
            format="json",
        )
        self.assertEqual(updated.status_code, 200)
        self.assertEqual(updated.data["review"], "Still happy with it.")
        self.assertEqual(ProductRating.objects.count(), 1)
        self.assertEqual(updated.data["average_rating"], 3.0)
        self.assertEqual(updated.data["rating_count"], 1)

        product_response = self.client.get(
            f"/api/v1/products/{self.product.id}/"
        )
        self.assertEqual(product_response.data["average_rating"], 3.0)
        self.assertEqual(product_response.data["rating_count"], 1)

        my_ratings = self.client.get("/api/v1/products/my-ratings/")
        self.assertEqual(
            my_ratings.data,
            [
                {
                    "product_id": self.product.id,
                    "rating": 3,
                    "review": "Still happy with it.",
                }
            ],
        )

    def test_rating_input_must_be_between_one_and_five_stars(self):
        self.create_purchase()
        response = self.client.post(
            f"/api/v1/products/{self.product.id}/rating/",
            {"rating": 6},
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(ProductRating.objects.count(), 0)

    def test_anonymous_users_cannot_submit_ratings(self):
        response = APIClient().post(
            f"/api/v1/products/{self.product.id}/rating/",
            {"rating": 5},
            format="json",
        )

        self.assertEqual(response.status_code, 401)


def test_product_list_filters_by_category(api_client, sample_product, db):
    other_product = Product.objects.create(
        name="Home decor product",
        category="home-decor",
        price="35.00",
        stock=2,
    )

    response = api_client.get(
        "/api/v1/products/",
        {"category": sample_product.category},
    )

    assert response.status_code == 200
    result_ids = {product["id"] for product in response.data}
    assert sample_product.id in result_ids
    assert other_product.id not in result_ids


def test_product_mutations_are_not_available_to_regular_or_admin_users(
    authenticated_client,
    admin_client,
    sample_product,
):
    list_url = "/api/v1/products/"
    detail_url = f"/api/v1/products/{sample_product.id}/"

    assert authenticated_client.post(list_url, {}).status_code == 405
    assert (
        authenticated_client.patch(
            detail_url,
            {"name": "Changed"},
        ).status_code
        == 405
    )
    assert authenticated_client.delete(detail_url).status_code == 405
    assert admin_client.post(list_url, {}).status_code == 405
