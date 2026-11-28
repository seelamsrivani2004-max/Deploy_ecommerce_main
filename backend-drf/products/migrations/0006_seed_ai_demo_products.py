from django.db import migrations


DEMO_PRODUCTS = (
    {
        "name": "Women's Linen Co-ord Set",
        "description": "A breathable linen-look set with a relaxed shirt and easy-fit trousers for warm days.",
        "category": "fashion",
        "audience": "women",
        "subcategory": "Western wear",
        "price": "79.00",
        "stock": 24,
        "sizes": ["S", "M", "L", "XL"],
        "colors": ["Green", "Beige"],
        "image": "products/ai-catalog/womens-linen-coord.svg",
    },
    {
        "name": "Men's Oxford Shirt",
        "description": "A versatile blue Oxford shirt with a crisp collar and comfortable everyday fit.",
        "category": "fashion",
        "audience": "men",
        "subcategory": "Shirts",
        "price": "45.00",
        "stock": 30,
        "sizes": ["S", "M", "L", "XL"],
        "colors": ["Blue", "White"],
        "image": "products/ai-catalog/mens-oxford-shirt.svg",
    },
    {
        "name": "Kids Rainbow Hoodie",
        "description": "A soft, cheerful hoodie with a roomy front pocket for everyday adventures.",
        "category": "fashion",
        "audience": "kids",
        "subcategory": "Western wear",
        "price": "29.99",
        "stock": 20,
        "sizes": ["S", "M", "L"],
        "colors": ["Red", "Pink"],
        "image": "products/ai-catalog/kids-rainbow-hoodie.svg",
    },
    {
        "name": "Celeste Pendant Necklace",
        "description": "A polished gold-tone chain with a luminous blue-inspired geometric pendant.",
        "category": "jewellery",
        "subcategory": "Necklaces",
        "price": "39.99",
        "stock": 18,
        "image": "products/ai-catalog/celeste-pendant-necklace.svg",
    },
    {
        "name": "Aurelia Everyday Hoops",
        "description": "Lightweight gold-tone hoops designed to add a simple, elegant finish to any look.",
        "category": "jewellery",
        "subcategory": "Earrings",
        "price": "24.50",
        "stock": 26,
        "image": "products/ai-catalog/aurelia-hoop-earrings.svg",
    },
    {
        "name": "Solstice Stacking Rings",
        "description": "A set of slender mixed-finish rings with a subtle colored accent stone.",
        "category": "jewellery",
        "subcategory": "Rings",
        "price": "32.00",
        "stock": 15,
        "image": "products/ai-catalog/solstice-stacking-rings.svg",
    },
    {
        "name": "Arc Ceramic Table Lamp",
        "description": "A warm-toned ceramic lamp that brings a soft, welcoming glow to a bedside or reading nook.",
        "category": "home-decor",
        "subcategory": "Lighting",
        "price": "89.00",
        "stock": 12,
        "image": "products/ai-catalog/arc-ceramic-lamp.svg",
    },
    {
        "name": "Woven Accent Cushion",
        "description": "A textured accent cushion in earthy tones, designed to bring warmth to a sofa or bed.",
        "category": "home-decor",
        "subcategory": "Cushions",
        "price": "34.00",
        "stock": 22,
        "image": "products/ai-catalog/woven-cushion.svg",
    },
    {
        "name": "Terracotta Leaf Planter",
        "description": "A modern terracotta planter with a clean silhouette for favorite indoor greenery.",
        "category": "home-decor",
        "subcategory": "Planters",
        "price": "27.50",
        "stock": 19,
        "image": "products/ai-catalog/terracotta-planter.svg",
    },
    {
        "name": "Terra Cookware Set",
        "description": "A coordinated cookware set with sturdy handles and a durable, easy-care finish.",
        "category": "kitchen",
        "subcategory": "Cookware",
        "price": "119.00",
        "stock": 10,
        "image": "products/ai-catalog/terra-cookware-set.svg",
    },
    {
        "name": "Alder Pour-over Kettle",
        "description": "A balanced gooseneck kettle for controlled pouring during coffee and tea preparation.",
        "category": "kitchen",
        "subcategory": "Appliances",
        "price": "54.00",
        "stock": 14,
        "image": "products/ai-catalog/alder-pour-over-kettle.svg",
    },
    {
        "name": "Stoneware Dinner Set",
        "description": "A calm, modern stoneware set with subtle accents for everyday meals and special dinners.",
        "category": "kitchen",
        "subcategory": "Dining",
        "price": "68.00",
        "stock": 16,
        "image": "products/ai-catalog/stoneware-dinner-set.svg",
    },
    {
        "name": "Pulse Wireless Earbuds",
        "description": "Compact wireless earbuds with a pocket-sized charging case for listening on the go.",
        "category": "gadgets",
        "subcategory": "Headphones",
        "price": "59.00",
        "stock": 25,
        "image": "products/ai-catalog/pulse-wireless-earbuds.svg",
    },
    {
        "name": "Loop Smartwatch",
        "description": "A clean, comfortable smartwatch design for checking the time and daily activity at a glance.",
        "category": "gadgets",
        "subcategory": "Smartwatches",
        "price": "89.99",
        "stock": 17,
        "image": "products/ai-catalog/loop-smartwatch.svg",
    },
    {
        "name": "Nova Portable Speaker",
        "description": "A compact Bluetooth speaker concept with a rich color finish for music around the home.",
        "category": "gadgets",
        "subcategory": "Speakers",
        "price": "49.50",
        "stock": 21,
        "image": "products/ai-catalog/nova-bluetooth-speaker.svg",
    },
    {
        "name": "SlateBook Everyday Laptop",
        "description": "A slim laptop concept with a vivid display, made for study, work, and everyday browsing.",
        "category": "electronics",
        "subcategory": "Laptops",
        "price": "649.00",
        "stock": 8,
        "image": "products/ai-catalog/slatebook-laptop.svg",
    },
    {
        "name": "ViewPro 4K Monitor",
        "description": "A wide, crisp monitor concept with an adjustable stand for a more comfortable desk setup.",
        "category": "electronics",
        "subcategory": "Computer accessories",
        "price": "329.00",
        "stock": 11,
        "image": "products/ai-catalog/viewpro-monitor.svg",
    },
    {
        "name": "Capture Mini Camera",
        "description": "A compact digital camera concept with a bright lens and simple controls for creative moments.",
        "category": "electronics",
        "subcategory": "Cameras",
        "price": "279.00",
        "stock": 9,
        "image": "products/ai-catalog/capture-mini-camera.svg",
    },
)


def add_demo_products(apps, schema_editor):
    Product = apps.get_model("products", "Product")
    for product_data in DEMO_PRODUCTS:
        defaults = product_data.copy()
        name = defaults.pop("name")
        if not Product.objects.filter(name=name).exists():
            Product.objects.create(name=name, **defaults)


class Migration(migrations.Migration):
    dependencies = [
        ("products", "0005_product_categories"),
    ]

    operations = [
        migrations.RunPython(
            add_demo_products,
            reverse_code=migrations.RunPython.noop,
        ),
    ]
