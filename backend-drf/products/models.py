from decimal import Decimal
from io import BytesIO

from django.conf import settings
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
    ("other", "Other"),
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
    price = models.DecimalField(
        max_digits=10,
        decimal_places=2,
        verbose_name="Price (INR)",
        help_text="Enter the price in Indian rupees (INR).",
    )
    stock = models.PositiveIntegerField()
    tax_percent = models.DecimalField(max_digits=10, decimal_places=2, default=Decimal('0.00'))
    is_active = models.BooleanField(default=True)
    brand = models.CharField(max_length=120, blank=True, default="")
    external_source = models.CharField(max_length=32, blank=True, default="")
    external_id = models.PositiveIntegerField(blank=True, null=True)
    external_category = models.CharField(max_length=40, blank=True, default="")
    external_images = models.JSONField(default=list, blank=True)

    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("external_source", "external_id"),
                name="unique_external_product_identity",
            ),
        ]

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


class ProductRating(models.Model):
    product = models.ForeignKey(
        Product,
        on_delete=models.CASCADE,
        related_name="ratings",
    )
    user = models.ForeignKey(
        settings.AUTH_USER_MODEL,
        on_delete=models.CASCADE,
        related_name="product_ratings",
    )
    rating = models.PositiveSmallIntegerField()
    review = models.TextField(blank=True, default="")
    created_at = models.DateTimeField(auto_now_add=True)
    updated_at = models.DateTimeField(auto_now=True)

    class Meta:
        constraints = [
            models.UniqueConstraint(
                fields=("user", "product"),
                name="unique_user_product_rating",
            ),
            models.CheckConstraint(
                condition=models.Q(rating__gte=1) & models.Q(rating__lte=5),
                name="product_rating_between_1_and_5",
            ),
        ]

    def __str__(self):
        return f"{self.user} rated {self.product} {self.rating}/5"