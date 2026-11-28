from django import forms
from django.contrib import admin
from .models import COLOR_CHOICES, SIZE_CHOICES, Product, ProductImage


class ProductAdminForm(forms.ModelForm):
    sizes = forms.MultipleChoiceField(
        choices=SIZE_CHOICES,
        required=False,
        widget=forms.CheckboxSelectMultiple,
    )
    colors = forms.MultipleChoiceField(
        choices=COLOR_CHOICES,
        required=False,
        widget=forms.CheckboxSelectMultiple,
    )

    class Meta:
        model = Product
        fields = "__all__"


class ProductImageInline(admin.TabularInline):
    model = ProductImage
    extra = 1


@admin.register(Product)
class ProductAdmin(admin.ModelAdmin):
    form = ProductAdminForm
    inlines = (ProductImageInline,)
    fields = (
        "name",
        "description",
        "image",
        "sizes",
        "colors",
        "price",
        "stock",
        "tax_percent",
        "is_active",
    )
    list_display = ("name", "price", "stock", "tax_percent", "is_active")
    list_filter = ("is_active",)
    search_fields = ("name", "description")