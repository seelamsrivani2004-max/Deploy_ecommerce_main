from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient

from carts.models import Cart, CartItem
from products.models import Product
from .models import Order


class PlaceOrderTests(TestCase):
    def setUp(self):
        user = get_user_model().objects.create_user(
            username="order-customer",
            email="order-customer@example.com",
            password="CustomerPassword123!",
        )
        self.client = APIClient()
        self.client.force_authenticate(user=user)
        self.cart = Cart.objects.create(user=user)
        self.product = Product.objects.create(
            name="Order test fabric",
            price="25.00",
            stock=5,
            sizes=["M"],
            colors=["Blue"],
        )
        self.shipping_address = {
            "phone": "5551234567",
            "address": "10 Main Street",
            "city": "Example City",
            "state": "CA",
            "zipCode": "90210",
        }

    def test_orders_confirm_for_cash_and_simulated_card_payments(self):
        for payment_method, payment_status in (
            ("CASH_ON_DELIVERY", "PENDING"),
            ("DEMO_CARD", "PAID"),
        ):
            CartItem.objects.create(
                cart=self.cart,
                product=self.product,
                quantity=1,
                size="M",
                color="Blue",
            )
            response = self.client.post(
                "/api/v1/orders/place/",
                {
                    "shippingAddress": self.shipping_address,
                    "payment_method": payment_method,
                },
                format="json",
            )

            self.assertEqual(response.status_code, 201)
            order = Order.objects.get(pk=response.data["id"])
            self.assertEqual(order.status, "CONFIRMED")
            self.assertEqual(order.payment_method, payment_method)
            self.assertEqual(order.payment_status, payment_status)
            self.assertEqual(response.data["items"][0]["product_name"], self.product.name)
            self.assertEqual(response.data["items"][0]["size"], "M")
            self.assertEqual(self.cart.items.count(), 0)

        self.product.refresh_from_db()
        self.assertEqual(self.product.stock, 3)

    def test_empty_or_out_of_stock_cart_does_not_create_an_order(self):
        empty_response = self.client.post(
            "/api/v1/orders/place/",
            {
                "shippingAddress": self.shipping_address,
                "payment_method": "CASH_ON_DELIVERY",
            },
            format="json",
        )
        self.assertEqual(empty_response.status_code, 400)
        self.assertEqual(Order.objects.count(), 0)

        self.product.stock = 0
        self.product.save(update_fields=["stock"])
        CartItem.objects.create(
            cart=self.cart,
            product=self.product,
            quantity=1,
            size="M",
            color="Blue",
        )
        stock_response = self.client.post(
            "/api/v1/orders/place/",
            {
                "shippingAddress": self.shipping_address,
                "payment_method": "CASH_ON_DELIVERY",
            },
            format="json",
        )
        self.assertEqual(stock_response.status_code, 400)
        self.assertIn("out of stock", stock_response.data["details"])
        self.assertNotIn("0 is left", stock_response.data["details"])
        self.assertEqual(Order.objects.count(), 0)
        self.assertEqual(self.cart.items.count(), 1)
