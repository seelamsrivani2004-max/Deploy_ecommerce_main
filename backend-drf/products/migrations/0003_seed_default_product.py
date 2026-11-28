from django.db import migrations


def create_default_product(apps, schema_editor):
    Product = apps.get_model("products", "Product")
    if not Product.objects.exists():
        Product.objects.create(
            name="Wireless Headphones",
            description=(
                "Premium wireless headphones with noise cancellation and "
                "superior sound quality."
            ),
            price="99.99",
            stock=15,
        )


class Migration(migrations.Migration):

    dependencies = [
        ("products", "0002_product_tax_percent"),
    ]

    operations = [
        migrations.RunPython(
            create_default_product,
            reverse_code=migrations.RunPython.noop,
        ),
    ]
