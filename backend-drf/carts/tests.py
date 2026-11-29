from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from products.models import Product
from .models import Cart, CartItem


def test_cart_add_update_remove_and_total(
    api_client,
    normal_user,
    sample_product,
):
    anonymous_response = api_client.get("/api/v1/cart/")
    assert anonymous_response.status_code == 401
    api_client.force_authenticate(user=normal_user)

    invalid_size = api_client.post(
        "/api/v1/cart/add/",
        {
            "product_id": sample_product.id,
            "quantity": 1,
            "size": "XL",
            "color": "Blue",
        },
        format="json",
    )
    assert invalid_size.status_code == 400

    missing_product = api_client.post(
        "/api/v1/cart/add/",
        {"quantity": 1},
        format="json",
    )
    assert missing_product.status_code == 400

    invalid_quantity = api_client.post(
        "/api/v1/cart/add/",
        {
            "product_id": sample_product.id,
            "quantity": "not-a-number",
        },
        format="json",
    )
    assert invalid_quantity.status_code == 400

    over_stock = api_client.post(
        "/api/v1/cart/add/",
        {
            "product_id": sample_product.id,
            "quantity": sample_product.stock + 1,
            "size": "M",
            "color": "Blue",
        },
        format="json",
    )
    assert over_stock.status_code == 400

    first_add = api_client.post(
        "/api/v1/cart/add/",
        {
            "product_id": sample_product.id,
            "quantity": 2,
            "size": "M",
            "color": "Blue",
        },
        format="json",
    )
    assert first_add.status_code == 200
    assert first_add.data["items"][0]["quantity"] == 2
    assert first_add.data["subtotal"] == "50.00"
    assert first_add.data["grand_total"] == "55.00"

    second_add = api_client.post(
        "/api/v1/cart/add/",
        {
            "product_id": sample_product.id,
            "quantity": 2,
            "size": "M",
            "color": "Blue",
        },
        format="json",
    )
    assert second_add.status_code == 200
    cart_item_id = second_add.data["items"][0]["id"]
    assert second_add.data["items"][0]["quantity"] == 4
    assert second_add.data["grand_total"] == "110.00"

    updated_item = api_client.patch(
        f"/api/v1/cart/items/{cart_item_id}/",
        {"change": 1},
        format="json",
    )
    assert updated_item.status_code == 200
    assert updated_item.data["quantity"] == 5
    assert updated_item.data["price"] == "25.00"

    invalid_change = api_client.patch(
        f"/api/v1/cart/items/{cart_item_id}/",
        {"change": "not-a-number"},
        format="json",
    )
    assert invalid_change.status_code == 400

    over_stock_change = api_client.patch(
        f"/api/v1/cart/items/{cart_item_id}/",
        {"change": 1},
        format="json",
    )
    assert over_stock_change.status_code == 400

    updated_cart = api_client.get("/api/v1/cart/")
    assert updated_cart.data["subtotal"] == "125.00"
    assert updated_cart.data["grand_total"] == "137.50"

    removed_item = api_client.delete(
        f"/api/v1/cart/items/{cart_item_id}/"
    )
    assert removed_item.status_code == 204
    assert api_client.get("/api/v1/cart/").data["items"] == []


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

    def test_guest_cart_merge_rejects_quantity_over_stock(self):
        cart = Cart.objects.create(user=self.user)
        existing_item = CartItem.objects.create(
            cart=cart,
            product=self.product,
            quantity=4,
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
                    }
                ]
            },
            format="json",
        )

        self.assertEqual(response.status_code, 400)
        existing_item.refresh_from_db()
        self.assertEqual(existing_item.quantity, 4)
