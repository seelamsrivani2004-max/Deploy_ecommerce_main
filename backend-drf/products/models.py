from decimal import Decimal
from io import BytesIO

from django.core.files.base import ContentFile
from django.db import models
from PIL import Image


SIZE_CHOICES = (
    ("XS", "XS"),
    ("S", "S"),
    ("M", "M"),
    ("L", "L"),
    ("XL", "XL"),
    ("XXL", "XXL"),
    ("Free Size", "Free Size"),
)

COLOR_CHOICES = (
    ("Black", "Black"),
    ("White", "White"),
    ("Red", "Red"),
    ("Blue", "Blue"),
    ("Green", "Green"),
    ("Yellow", "Yellow"),
    ("Pink", "Pink"),
    ("Purple", "Purple"),
    ("Brown", "Brown"),
    ("Gray", "Gray"),
    ("Navy", "Navy"),
    ("Beige", "Beige"),
)

CATEGORY_CHOICES = (
    ("fashion", "Fashion"),
    ("jewellery", "Jewellery"),
    ("home-decor", "Home Decor"),
    ("kitchen", "Kitchen"),
    ("gadgets", "Gadgets"),
    ("electronics", "Electronics"),
)

AUDIENCE_CHOICES = (
    ("women", "Women"),
    ("men", "Men"),
    ("kids", "Kids"),
)


def resize_product_image(uploaded_image):
    with Image.open(uploaded_image) as image:
        image.thumbnail((800, 800), Image.Resampling.LANCZOS)
        output = BytesIO()
        image.save(output, format=image.format, optimize=True)

    return ContentFile(output.getvalue())


class Product(models.Model):
    name = models.CharField(max_length=200)
    description = models.TextField(blank=True)
    image = models.ImageField(upload_to='products/', blank=True, null=True)
    category = models.CharField(
        max_length=20,
        choices=CATEGORY_CHOICES,
        blank=True,
        default="",
    )
    audience = models.CharField(
        max_length=20,
        choices=AUDIENCE_CHOICES,
        blank=True,
        default="",
    )
    subcategory = models.CharField(max_length=80, blank=True, default="")
    sizes = models.JSONField(default=list, blank=True)
    colors = models.JSONField(default=list, blank=True)
    price = models.DecimalField(max_digits=6, decimal_places=2) # 200.00
    stock = models.PositiveIntegerField()
    tax_percent = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    is_active = models.BooleanField(default=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return self.name

    def save(self, *args, **kwargs):
        if self.image and not self.image._committed:
            self.image.save(
                self.image.name,
                resize_product_image(self.image),
                save=False,
            )

        super().save(*args, **kwargs)


class ProductImage(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="gallery_images",
    )
    image = models.ImageField(upload_to="products/")
    position = models.PositiveIntegerField(default=0)

    class Meta:
        ordering = ("position", "id")

    def __str__(self):
        return f"{self.product.name} image {self.position + 1}"

    def save(self, *args, **kwargs):
        if self.image and not self.image._committed:
            self.image.save(
                self.image.name,
                resize_product_image(self.image),
                save=False,
            )

        super().save(*args, **kwargs)