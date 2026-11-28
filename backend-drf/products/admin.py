import json

from django import forms
from django.contrib import admin
from .models import (
    COLOR_CHOICES,
    SIZE_CHOICES,
    Product,
    ProductImage,
)
from .taxonomy import get_subcategory_choices, get_subcategory_map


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
    subcategory = forms.ChoiceField(
        choices=(("", "---------"),),
        required=False,
    )

    class Meta:
        model = Product
        fields = "__all__"

    def __init__(self, *args, **kwargs):
        super().__init__(*args, **kwargs)
        category = self.data.get(
            self.add_prefix("category"),
            self.initial.get("category", self.instance.category),
        )
        audience = self.data.get(
            self.add_prefix("audience"),
            self.initial.get("audience", self.instance.audience),
        )
        self.fields["subcategory"].choices = get_subcategory_choices(
            category,
            audience,
        )
        self.fields["subcategory"].widget.attrs["data-subcategory-map"] = (
            json.dumps(get_subcategory_map())
        )

    class Media:
        js = ("products/admin_product_subcategories.js",)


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
        "category",
        "audience",
        "subcategory",
        "brand",
        "external_source",
        "external_id",
        "external_category",
        "sizes",
        "colors",
        "price",
        "stock",
        "tax_percent",
        "is_active",
    )
    list_display = (
        "name",
        "category",
        "audience",
        "subcategory",
        "external_source",
        "external_id",
        "price",
        "stock",
        "tax_percent",
        "is_active",
    )
    list_filter = ("category", "audience", "is_active")
    search_fields = ("name", "description", "subcategory")
    readonly_fields = ("external_source", "external_id", "external_category")