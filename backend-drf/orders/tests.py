from carts.models import Cart, CartItem
from .models import Order


SHIPPING_ADDRESS = {
    "phone": "5551234567",
    "address": "10 Main Street",
    "city": "Example City",
    "state": "CA",
    "zipCode": "90210",
}


def test_order_totals_stock_duplicate_request_and_user_scope(
    authenticated_client,
    normal_user,
    sample_product,
    django_user_model,
    mocker,
    db,
):
    mocker.patch("orders.views.send_order_notification_safely")
    cart, _ = Cart.objects.get_or_create(user=normal_user)

    for payment_method, expected_payment_status in (
        ("CASH_ON_DELIVERY", "PENDING"),
        ("DEMO_CARD", "PAID"),
    ):
        CartItem.objects.create(
            cart=cart,
            product=sample_product,
            quantity=1,
            size="M",
            color="Blue",
        )
        response = authenticated_client.post(
            "/api/v1/orders/place/",
            {
                "shippingAddress": SHIPPING_ADDRESS,
                "payment_method": payment_method,
            },
            format="json",
        )

        assert response.status_code == 201
        assert response.data["subtotal"] == "25.00"
        assert response.data["tax_amount"] == "2.50"
        assert response.data["grand_total"] == "27.50"
        assert response.data["payment_status"] == expected_payment_status
        assert response.data["items"][0]["product_name"] == sample_product.name

        if payment_method == "CASH_ON_DELIVERY":
            duplicate_response = authenticated_client.post(
                "/api/v1/orders/place/",
                {
                    "shippingAddress": SHIPPING_ADDRESS,
                    "payment_method": payment_method,
                },
                format="json",
            )
            assert duplicate_response.status_code == 400
            assert Order.objects.count() == 1

    sample_product.refresh_from_db()
    assert sample_product.stock == 3
    assert cart.items.count() == 0

    another_user = django_user_model.objects.create_user(
        username="another-customer",
        email="another-customer@example.com",
        password="CustomerPassword123!",
    )
    another_order = Order.objects.create(
        user=another_user,
        subtotal="25.00",
        tax_amount="2.50",
        grand_total="27.50",
    )
    my_orders = authenticated_client.get("/api/v1/orders/")
    my_order_ids = {order["id"] for order in my_orders.data}
    assert my_orders.status_code == 200
    assert len(my_order_ids) == 2
    assert another_order.id not in my_order_ids


def test_order_rejects_bad_input_unauthorized_and_stock_overrun(
    api_client,
    normal_user,
    sample_product,
    db,
):
    place_order_url = "/api/v1/orders/place/"
    valid_order_data = {
        "shippingAddress": SHIPPING_ADDRESS,
        "payment_method": "CASH_ON_DELIVERY",
    }

    unauthorized = api_client.post(
        place_order_url,
        valid_order_data,
        format="json",
    )
    assert unauthorized.status_code == 401
    api_client.force_authenticate(user=normal_user)

    missing_address = api_client.post(
        place_order_url,
        {"payment_method": "CASH_ON_DELIVERY"},
        format="json",
    )
    assert missing_address.status_code == 400

    invalid_payment = api_client.post(
        place_order_url,
        {
            "shippingAddress": SHIPPING_ADDRESS,
            "payment_method": "REAL_GATEWAY",
        },
        format="json",
    )
    assert invalid_payment.status_code == 400

    malformed_payment = api_client.post(
        place_order_url,
        {
            "shippingAddress": SHIPPING_ADDRESS,
            "payment_method": ["CASH_ON_DELIVERY"],
        },
        format="json",
    )
    assert malformed_payment.status_code == 400

    overlong_address = api_client.post(
        place_order_url,
        {
            "shippingAddress": {
                **SHIPPING_ADDRESS,
                "address": "A" * 201,
            },
            "payment_method": "CASH_ON_DELIVERY",
        },
        format="json",
    )
    assert overlong_address.status_code == 400

    empty_cart = api_client.post(
        place_order_url,
        valid_order_data,
        format="json",
    )
    assert empty_cart.status_code == 400

    cart, _ = Cart.objects.get_or_create(user=normal_user)
    cart_item = CartItem.objects.create(
        cart=cart,
        product=sample_product,
        quantity=sample_product.stock + 1,
        size="M",
        color="Blue",
    )
    overstock = api_client.post(
        place_order_url,
        valid_order_data,
        format="json",
    )
    assert overstock.status_code == 400
    assert Order.objects.count() == 0
    assert cart_item.quantity == sample_product.stock + 1

    cart_item.quantity = 1
    cart_item.save(update_fields=["quantity"])
    sample_product.is_active = False
    sample_product.save(update_fields=["is_active"])
    inactive_product = api_client.post(
        place_order_url,
        valid_order_data,
        format="json",
    )
    assert inactive_product.status_code == 400
    assert Order.objects.count() == 0
