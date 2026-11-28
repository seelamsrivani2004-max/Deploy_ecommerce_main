from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("products", "0004_product_options_and_gallery"),
    ]

    operations = [
        migrations.AddField(
            model_name="product",
            name="category",
            field=models.CharField(
                blank=True,
                choices=[
                    ("fashion", "Fashion"),
                    ("jewellery", "Jewellery"),
                    ("home-decor", "Home Decor"),
                    ("kitchen", "Kitchen"),
                    ("gadgets", "Gadgets"),
                    ("electronics", "Electronics"),
                ],
                default="",
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name="product",
            name="audience",
            field=models.CharField(
                blank=True,
                choices=[
                    ("women", "Women"),
                    ("men", "Men"),
                    ("kids", "Kids"),
                ],
                default="",
                max_length=20,
            ),
        ),
        migrations.AddField(
            model_name="product",
            name="subcategory",
            field=models.CharField(blank=True, default="", max_length=80),
        ),
    ]
