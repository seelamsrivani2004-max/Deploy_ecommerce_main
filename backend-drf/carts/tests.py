from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from products.models import Product
from .models import Cart, CartItem


class CartVariantTests(TestCase):
    def setUp(self):
        user = get_user_model().objects.create_user(
            username="fabric-shopper",
            email="shopper@example.com",
            password="test-password",
        )
        self.user = user
        self.client = APIClient()
        self.client.force_authenticate(user=user)
        self.product = Product.objects.create(
            name="Fabric product",
            price="20.00",
            stock=5,
            sizes=["M", "L"],
            colors=["Blue", "Red"],
        )

    def test_variant_options_are_required_and_cart_lines_remain_distinct(self):
        missing_options = self.client.post(
            "/api/v1/cart/add/",
            {"product_id": self.product.id, "quantity": 1},
            format="json",
        )
        self.assertEqual(missing_options.status_code, 400)

        for size in ("M", "L"):
            response = self.client.post(
                "/api/v1/cart/add/",
                {
                    "product_id": self.product.id,
                    "quantity": 1,
                    "size": size,
                    "color": "Blue",
                },
                format="json",
            )
            self.assertEqual(response.status_code, 200)

        self.assertEqual(CartItem.objects.count(), 2)
        self.assertSetEqual(
            set(CartItem.objects.values_list("size", flat=True)),
            {"M", "L"},
        )

    def test_cart_response_includes_stock_for_out_of_stock_products(self):
        CartItem.objects.create(
            cart=Cart.objects.create(user=self.user),
            product=self.product,
        )
        self.product.stock = 0
        self.product.save(update_fields=["stock"])

        response = self.client.get("/api/v1/cart/")

        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["items"][0]["stock"], 0)

    def test_guest_cart_merge_keeps_variants_separate_and_rejects_invalid_data(self):
        cart = Cart.objects.create(user=self.user)
        existing_item = CartItem.objects.create(
            cart=cart,
            product=self.product,
            quantity=3,
            size="M",
            color="Blue",
        )

        response = self.client.post(
            "/api/v1/cart/merge/",
            {
                "items": [
                    {
                        "product_id": self.product.id,
                        "quantity": 2,
                        "size": "M",
                        "color": "Blue",
                    },
                    {
                        "product_id": self.product.id,
                        "quantity": 1,
                        "size": "L",
                        "color": "Black",
                    },
                ]
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        self.assertEqual(existing_item.quantity, 3)

        response = self.client.post(
            "/api/v1/cart/merge/",
            {
                "items": [
                    {
                        "product_id": self.product.id,
                        "quantity": 2,
                        "size": "M",
                        "color": "Blue",
                    },
                    {
                        "product_id": self.product.id,
                        "quantity": 1,
                        "size": "L",
                        "color": "Red",
                    },
                ]
            },
            format="json",
        )

        self.assertEqual(response.status_code, 200)
        self.assertEqual(CartItem.objects.count(), 2)
        existing_item.refresh_from_db()
        self.assertEqual(existing_item.quantity, 5)
        self.assertSetEqual(
            set(CartItem.objects.values_list("color", flat=True)),
            {"Blue", "Red"},
        )
