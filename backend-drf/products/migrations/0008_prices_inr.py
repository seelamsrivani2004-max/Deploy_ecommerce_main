from decimal import Decimal, ROUND_HALF_UP

from django.db import migrations, models


USD_TO_INR_RATE = Decimal("92.976116")
CENT = Decimal("0.01")


def convert_prices(apps, schema_editor):
    Product = apps.get_model("products", "Product")
    database = schema_editor.connection.alias
    batch = []

    for product in Product.objects.using(database).only("pk", "price").iterator():
        product.price = (product.price * USD_TO_INR_RATE).quantize(
            CENT,
            rounding=ROUND_HALF_UP,
        )
        batch.append(product)
        if len(batch) == 1000:
            Product.objects.using(database).bulk_update(batch, ["price"])
            batch.clear()

    if batch:
        Product.objects.using(database).bulk_update(batch, ["price"])


def revert_prices(apps, schema_editor):
    Product = apps.get_model("products", "Product")
    database = schema_editor.connection.alias
    batch = []

    for product in Product.objects.using(database).only("pk", "price").iterator():
        product.price = (product.price / USD_TO_INR_RATE).quantize(
            CENT,
            rounding=ROUND_HALF_UP,
        )
        batch.append(product)
        if len(batch) == 1000:
            Product.objects.using(database).bulk_update(batch, ["price"])
            batch.clear()

    if batch:
        Product.objects.using(database).bulk_update(batch, ["price"])


class Migration(migrations.Migration):

    dependencies = [
        ("products", "0007_external_catalog_fields"),
    ]

    operations = [
        migrations.AlterField(
            model_name="product",
            name="price",
            field=models.DecimalField(
                decimal_places=2,
                help_text="Enter the price in Indian rupees (INR).",
                max_digits=10,
                verbose_name="Price (INR)",
            ),
        ),
        migrations.RunPython(convert_prices, revert_prices),
    ]
