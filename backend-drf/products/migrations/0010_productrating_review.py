from django.db import migrations, models


class Migration(migrations.Migration):

    dependencies = [
        ("products", "0009_productrating"),
    ]

    operations = [
        migrations.AddField(
            model_name="productrating",
            name="review",
            field=models.TextField(blank=True, default=""),
        ),
    ]
