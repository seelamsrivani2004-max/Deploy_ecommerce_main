from decimal import Decimal, InvalidOperation
from urllib.parse import urlsplit

from django.conf import settings
from django.core.management.base import BaseCommand, CommandError
from django.db import transaction

from products.currency import usd_to_inr
from products.integrations.dummyjson import fetch_all_products, map_external_category
from products.models import Product


class Command(BaseCommand):
    help = "Import or update the local catalog from DummyJSON."

    def add_arguments(self, parser):
        parser.add_argument(
            "--dry-run",
            action="store_true",
            help="Fetch and validate products without saving them.",
        )

    def handle(self, *args, **options):
        external_products = fetch_all_products(settings.DUMMYJSON_PRODUCTS_URL)
        prepared_products = []
        seen_ids = set()

        for external_product in external_products:
            external_id, defaults = self.prepare_product(external_product)
            if external_id in seen_ids:
                raise CommandError(
                    f"DummyJSON returned duplicate product ID {external_id}."
                )
            seen_ids.add(external_id)
            prepared_products.append((external_id, defaults))

        if options["dry_run"]:
            self.stdout.write(
                self.style.SUCCESS(
                    f"Validated {len(prepared_products)} DummyJSON products; "
                    "no database changes made."
                )
            )
            return

        created_count = 0
        updated_count = 0
        with transaction.atomic():
            for external_id, defaults in prepared_products:
                _, created = Product.objects.update_or_create(
                    external_source="dummyjson",
                    external_id=external_id,
                    defaults=defaults,
                )
                if created:
                    created_count += 1
                else:
                    updated_count += 1

        self.stdout.write(
            self.style.SUCCESS(
                f"DummyJSON sync complete: {created_count} created, "
                f"{updated_count} updated."
            )
        )

    def prepare_product(self, external_product):
        if not isinstance(external_product, dict):
            raise CommandError("DummyJSON returned an invalid product record.")

        external_id = external_product.get("id")
        title = external_product.get("title")
        category_slug = external_product.get("category")
        stock = external_product.get("stock")
        if (
            not isinstance(external_id, int)
            or isinstance(external_id, bool)
            or external_id < 1
        ):
            raise CommandError("DummyJSON returned a product with an invalid ID.")
        if not isinstance(title, str) or not title.strip() or len(title) > 200:
            raise CommandError(
                f"DummyJSON product {external_id} has an invalid title."
            )
        if not isinstance(stock, int) or isinstance(stock, bool) or stock < 0:
            raise CommandError(
                f"DummyJSON product {external_id} has invalid stock."
            )
        if not isinstance(category_slug, str):
            raise CommandError(
                f"DummyJSON product {external_id} has no category."
            )

        try:
            price = Decimal(str(external_product["price"])).quantize(
                Decimal("0.01")
            )
        except (KeyError, InvalidOperation, ValueError) as error:
            raise CommandError(
                f"DummyJSON product {external_id} has an invalid price."
            ) from error
        if not price.is_finite() or price < 0 or price >= Decimal("100000000"):
            raise CommandError(
                f"DummyJSON product {external_id} has a price outside the "
                "supported range."
            )
        price = usd_to_inr(price)
        if price >= Decimal("100000000"):
            raise CommandError(
                f"DummyJSON product {external_id} has an INR price outside "
                "the supported range."
            )

        image_urls = external_product.get("images") or []
        if not isinstance(image_urls, list):
            raise CommandError(
                f"DummyJSON product {external_id} has invalid image data."
            )
        if not image_urls and external_product.get("thumbnail"):
            image_urls = [external_product["thumbnail"]]
        if any(not isinstance(image_url, str) for image_url in image_urls):
            raise CommandError(
                f"DummyJSON product {external_id} has an unsupported image URL."
            )
        image_urls = list(dict.fromkeys(image_urls))
        if not image_urls:
            raise CommandError(
                f"DummyJSON product {external_id} does not have an image."
            )
        for image_url in image_urls:
            try:
                parsed_image_url = urlsplit(image_url)
                valid_image_url = (
                    parsed_image_url.scheme == "https"
                    and parsed_image_url.hostname == "cdn.dummyjson.com"
                    and parsed_image_url.port in (None, 443)
                    and not parsed_image_url.username
                    and not parsed_image_url.password
                )
            except ValueError:
                valid_image_url = False
            if not valid_image_url:
                raise CommandError(
                    f"DummyJSON product {external_id} has an unsupported image URL."
                )

        category, audience, subcategory = map_external_category(category_slug)
        return external_id, {
            "name": title.strip(),
            "description": str(external_product.get("description") or ""),
            "brand": str(external_product.get("brand") or "")[:120],
            "price": price,
            "stock": stock,
            "is_active": True,
            "category": category,
            "audience": audience,
            "subcategory": subcategory,
            "external_category": category_slug,
            "external_images": image_urls,
        }
