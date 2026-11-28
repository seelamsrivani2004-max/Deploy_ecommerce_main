import json
from urllib.error import URLError
from urllib.parse import parse_qsl, urlencode, urlsplit, urlunsplit
from urllib.request import Request, urlopen

from django.core.management.base import CommandError


PAGE_SIZE = 100

DUMMYJSON_CATEGORY_MAP = {
    "beauty": ("other", "", "Beauty"),
    "fragrances": ("other", "", "Fragrances"),
    "furniture": ("home-decor", "", "Furniture"),
    "groceries": ("other", "", "Groceries"),
    "home-decoration": ("home-decor", "", "Wall decor"),
    "kitchen-accessories": ("kitchen", "", "Kitchen tools"),
    "laptops": ("electronics", "", "Laptops"),
    "mens-shirts": ("fashion", "men", "Shirts"),
    "mens-shoes": ("fashion", "men", "Shoes"),
    "mens-watches": ("jewellery", "", "Watches"),
    "mobile-accessories": ("gadgets", "", "Mobile accessories"),
    "motorcycle": ("other", "", "Motorcycle"),
    "skin-care": ("other", "", "Skin care"),
    "smartphones": ("gadgets", "", "Smartphones"),
    "sports-accessories": ("other", "", "Sports accessories"),
    "sunglasses": ("jewellery", "", "Sunglasses"),
    "tablets": ("electronics", "", "Tablets"),
    "tops": ("fashion", "women", "Western wear"),
    "vehicle": ("other", "", "Vehicles"),
    "womens-bags": ("fashion", "women", "Bags"),
    "womens-dresses": ("fashion", "women", "Dresses"),
    "womens-jewellery": ("jewellery", "", "Jewellery sets"),
    "womens-shoes": ("fashion", "women", "Shoes"),
    "womens-watches": ("jewellery", "", "Watches"),
}


def map_external_category(category):
    try:
        return DUMMYJSON_CATEGORY_MAP[category]
    except KeyError as error:
        raise CommandError(
            f"DummyJSON category {category!r} has no store category mapping. "
            "Update products/integrations/dummyjson.py before syncing."
        ) from error


def fetch_all_products(api_url):
    parsed_url = urlsplit(api_url)
    try:
        valid_api_url = (
            parsed_url.scheme == "https"
            and parsed_url.hostname == "dummyjson.com"
            and parsed_url.path.rstrip("/") == "/products"
            and parsed_url.port in (None, 443)
            and not parsed_url.username
            and not parsed_url.password
        )
    except ValueError:
        valid_api_url = False
    if not valid_api_url:
        raise CommandError(
            "DUMMYJSON_PRODUCTS_URL must use https://dummyjson.com/products."
        )

    products = []
    total = None
    skip = 0

    while total is None or skip < total:
        page_url = _page_url(parsed_url, skip)
        request = Request(
            page_url,
            headers={
                "Accept": "application/json",
                "User-Agent": "ClickMart catalog sync",
            },
        )
        try:
            with urlopen(request, timeout=30) as response:
                payload = json.loads(response.read().decode("utf-8"))
        except (URLError, TimeoutError, UnicodeDecodeError, json.JSONDecodeError) as error:
            raise CommandError(f"Unable to fetch DummyJSON products: {error}") from error

        page_products = payload.get("products") if isinstance(payload, dict) else None
        page_total = payload.get("total") if isinstance(payload, dict) else None
        if not isinstance(page_products, list) or not isinstance(page_total, int):
            raise CommandError("DummyJSON returned an unexpected products response.")
        if total is None:
            total = page_total
        elif page_total != total:
            raise CommandError("DummyJSON catalog total changed during pagination.")
        if not page_products and skip < total:
            raise CommandError("DummyJSON returned an empty page before the catalog ended.")

        products.extend(page_products)
        skip += len(page_products)

    if not products:
        raise CommandError("DummyJSON returned no products.")
    return products


def _page_url(parsed_url, skip):
    query = dict(parse_qsl(parsed_url.query, keep_blank_values=True))
    query.update({"limit": str(PAGE_SIZE), "skip": str(skip)})
    return urlunsplit(
        (
            parsed_url.scheme,
            parsed_url.netloc,
            parsed_url.path,
            urlencode(query),
            "",
        )
    )
