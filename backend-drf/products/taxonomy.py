FASHION_SUBCATEGORY_CHOICES = {
    "women": (
        ("Ethnic wear", "Ethnic wear"),
        ("Western wear", "Western wear"),
        ("Kurtis", "Kurtis"),
        ("Sarees", "Sarees"),
        ("Dresses", "Dresses"),
        ("Shoes", "Shoes"),
        ("Bags", "Bags"),
        ("Jeans", "Jeans"),
        ("Innerwear", "Innerwear"),
    ),
    "men": (
        ("Ethnic wear", "Ethnic wear"),
        ("Western wear", "Western wear"),
        ("Shirts", "Shirts"),
        ("T-shirts", "T-shirts"),
        ("Shoes", "Shoes"),
        ("Jeans", "Jeans"),
        ("Innerwear", "Innerwear"),
    ),
    "kids": (
        ("Girls", "Girls"),
        ("Boys", "Boys"),
        ("Ethnic wear", "Ethnic wear"),
        ("Western wear", "Western wear"),
        ("Jeans", "Jeans"),
        ("Innerwear", "Innerwear"),
    ),
}

CATEGORY_SUBCATEGORY_CHOICES = {
    "fashion": FASHION_SUBCATEGORY_CHOICES,
    "jewellery": {
        "": (
            ("Earrings", "Earrings"),
            ("Necklaces", "Necklaces"),
            ("Rings", "Rings"),
            ("Bangles", "Bangles"),
            ("Jewellery sets", "Jewellery sets"),
            ("Watches", "Watches"),
            ("Sunglasses", "Sunglasses"),
        ),
    },
    "home-decor": {
        "": (
            ("Wall decor", "Wall decor"),
            ("Lighting", "Lighting"),
            ("Curtains", "Curtains"),
            ("Rugs", "Rugs"),
            ("Bedding", "Bedding"),
            ("Cushions", "Cushions"),
            ("Planters", "Planters"),
            ("Furniture", "Furniture"),
            ("Storage", "Storage"),
        ),
    },
    "kitchen": {
        "": (
            ("Cookware", "Cookware"),
            ("Appliances", "Appliances"),
            ("Dining", "Dining"),
            ("Storage", "Storage"),
            ("Kitchen tools", "Kitchen tools"),
        ),
    },
    "gadgets": {
        "": (
            ("Mobile accessories", "Mobile accessories"),
            ("Smartwatches", "Smartwatches"),
            ("Headphones", "Headphones"),
            ("Speakers", "Speakers"),
            ("Smartphones", "Smartphones"),
            ("Gaming", "Gaming"),
            ("Smart home", "Smart home"),
        ),
    },
    "electronics": {
        "": (
            ("Mobiles", "Mobiles"),
            ("Laptops", "Laptops"),
            ("Televisions", "Televisions"),
            ("Cameras", "Cameras"),
            ("Audio", "Audio"),
            ("Computer accessories", "Computer accessories"),
            ("Tablets", "Tablets"),
        ),
    },
    "other": {
        "": (
            ("Beauty", "Beauty"),
            ("Fragrances", "Fragrances"),
            ("Groceries", "Groceries"),
            ("Motorcycle", "Motorcycle"),
            ("Skin care", "Skin care"),
            ("Sports accessories", "Sports accessories"),
            ("Vehicles", "Vehicles"),
        ),
    },
}


def get_subcategory_choices(category="", audience=""):
    choices_by_audience = CATEGORY_SUBCATEGORY_CHOICES.get(category, {})
    if category == "fashion":
        if audience in FASHION_SUBCATEGORY_CHOICES:
            choices = FASHION_SUBCATEGORY_CHOICES[audience]
        else:
            choices = tuple(
                dict.fromkeys(
                    choice
                    for audience_choices in FASHION_SUBCATEGORY_CHOICES.values()
                    for choice in audience_choices
                )
            )
    else:
        choices = choices_by_audience.get("", ())

    return (("", "---------"), *choices)


def get_subcategory_map():
    subcategory_map = {
        category: {
            audience: [list(choice) for choice in choices]
            for audience, choices in choices_by_audience.items()
        }
        for category, choices_by_audience in CATEGORY_SUBCATEGORY_CHOICES.items()
        if category != "fashion"
    }
    subcategory_map["fashion"] = {
        "": [list(choice) for choice in get_subcategory_choices("fashion")[1:]],
        **{
            audience: [list(choice) for choice in choices]
            for audience, choices in FASHION_SUBCATEGORY_CHOICES.items()
        },
    }
    return subcategory_map
