from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from products.models import Product
from .models import CartItem


class CartVariantTests(TestCase):
    def setUp(self):
        user = get_user_model().objects.create_user(
            username="fabric-shopper",
            email="shopper@example.com",
            password="test-password",
        )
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
