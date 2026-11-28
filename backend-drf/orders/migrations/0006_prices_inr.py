from decimal import Decimal, ROUND_HALF_UP

from django.db import migrations


USD_TO_INR_RATE = Decimal("92.976116")
CENT = Decimal("0.01")


def convert_amount(amount):
    return (amount * USD_TO_INR_RATE).quantize(
        CENT,
        rounding=ROUND_HALF_UP,
    )


def convert_order_prices(apps, schema_editor):
    Order = apps.get_model("orders", "Order")
    OrderItem = apps.get_model("orders", "OrderItem")
    database = schema_editor.connection.alias
    batch = []

    for order in Order.objects.using(database).only(
        "pk",
        "subtotal",
        "tax_amount",
        "grand_total",
    ).iterator():
        order.subtotal = convert_amount(order.subtotal)
        order.tax_amount = convert_amount(order.tax_amount)
        order.grand_total = order.subtotal + order.tax_amount
        batch.append(order)
        if len(batch) == 1000:
            Order.objects.using(database).bulk_update(
                batch,
                ["subtotal", "tax_amount", "grand_total"],
            )
            batch.clear()

    if batch:
        Order.objects.using(database).bulk_update(
            batch,
            ["subtotal", "tax_amount", "grand_total"],
        )

    batch = []
    for item in OrderItem.objects.using(database).only(
        "pk",
        "price",
        "total_price",
    ).iterator():
        item.price = convert_amount(item.price)
        item.total_price = convert_amount(item.total_price)
        batch.append(item)
        if len(batch) == 1000:
            OrderItem.objects.using(database).bulk_update(
                batch,
                ["price", "total_price"],
            )
            batch.clear()

    if batch:
        OrderItem.objects.using(database).bulk_update(
            batch,
            ["price", "total_price"],
        )


def revert_order_prices(apps, schema_editor):
    Order = apps.get_model("orders", "Order")
    OrderItem = apps.get_model("orders", "OrderItem")
    database = schema_editor.connection.alias
    batch = []

    for order in Order.objects.using(database).only(
        "pk",
        "subtotal",
        "tax_amount",
        "grand_total",
    ).iterator():
        order.subtotal = (order.subtotal / USD_TO_INR_RATE).quantize(
            CENT,
            rounding=ROUND_HALF_UP,
        )
        order.tax_amount = (order.tax_amount / USD_TO_INR_RATE).quantize(
            CENT,
            rounding=ROUND_HALF_UP,
        )
        order.grand_total = order.subtotal + order.tax_amount
        batch.append(order)
        if len(batch) == 1000:
            Order.objects.using(database).bulk_update(
                batch,
                ["subtotal", "tax_amount", "grand_total"],
            )
            batch.clear()

    if batch:
        Order.objects.using(database).bulk_update(
            batch,
            ["subtotal", "tax_amount", "grand_total"],
        )

    batch = []
    for item in OrderItem.objects.using(database).only(
        "pk",
        "price",
        "total_price",
    ).iterator():
        item.price = (item.price / USD_TO_INR_RATE).quantize(
            CENT,
            rounding=ROUND_HALF_UP,
        )
        item.total_price = (item.total_price / USD_TO_INR_RATE).quantize(
            CENT,
            rounding=ROUND_HALF_UP,
        )
        batch.append(item)
        if len(batch) == 1000:
            OrderItem.objects.using(database).bulk_update(
                batch,
                ["price", "total_price"],
            )
            batch.clear()

    if batch:
        OrderItem.objects.using(database).bulk_update(
            batch,
            ["price", "total_price"],
        )


class Migration(migrations.Migration):

    dependencies = [
        ("orders", "0005_order_payment_method_status"),
        ("products", "0008_prices_inr"),
    ]

    operations = [
        migrations.RunPython(convert_order_prices, revert_order_prices),
    ]
