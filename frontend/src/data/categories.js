import {
  AudioLines,
  Baby,
  BedDouble,
  Camera,
  CookingPot,
  Footprints,
  Gamepad2,
  Gem,
  Headphones,
  Heart,
  House,
  Laptop,
  Lightbulb,
  Monitor,
  PanelsTopLeft,
  Shirt,
  ShoppingBag,
  Smartphone,
  Sofa,
  Sparkles,
  Tv,
  UserRound,
  UsersRound,
  Utensils,
  Watch,
} from "lucide-react";

const fashionAudiences = [
  {
    id: "women",
    label: "Women",
    icon: UserRound,
    subcategories: [
      ["ethnic-wear", "Ethnic wear", Shirt],
      ["western-wear", "Western wear", Sparkles],
      ["kurtis", "Kurtis", Shirt],
      ["sarees", "Sarees", ShoppingBag],
      ["dresses", "Dresses", Sparkles],
      ["shoes", "Shoes", Footprints],
      ["bags", "Bags", ShoppingBag],
      ["jeans", "Jeans", Footprints],
      ["innerwear", "Innerwear", Heart],
    ],
  },
  {
    id: "men",
    label: "Men",
    icon: UserRound,
    subcategories: [
      ["ethnic-wear", "Ethnic wear", Shirt],
      ["western-wear", "Western wear", Sparkles],
      ["shirts", "Shirts", Shirt],
      ["t-shirts", "T-shirts", Shirt],
      ["shoes", "Shoes", Footprints],
      ["jeans", "Jeans", Footprints],
      ["innerwear", "Innerwear", Heart],
    ],
  },
  {
    id: "kids",
    label: "Kids",
    icon: Baby,
    subcategories: [
      ["girls", "Girls", Sparkles],
      ["boys", "Boys", Shirt],
      ["ethnic-wear", "Ethnic wear", ShoppingBag],
      ["western-wear", "Western wear", Shirt],
      ["jeans", "Jeans", Footprints],
      ["innerwear", "Innerwear", Heart],
    ],
  },
];

export const productCategories = [
  { id: "fashion", label: "Fashion", icon: Shirt, audiences: fashionAudiences },
  {
    id: "jewellery",
    label: "Jewellery",
    icon: Gem,
    subcategories: [
      ["earrings", "Earrings", Sparkles],
      ["necklaces", "Necklaces", Gem],
      ["rings", "Rings", Heart],
      ["bangles", "Bangles", Watch],
      ["jewellery-sets", "Jewellery sets", Gem],
      ["watches", "Watches", Watch],
      ["sunglasses", "Sunglasses", Sparkles],
    ],
  },
  {
    id: "home-decor",
    label: "Home decor",
    icon: House,
    subcategories: [
      ["wall-decor", "Wall decor", PanelsTopLeft],
      ["lighting", "Lighting", Lightbulb],
      ["curtains", "Curtains", PanelsTopLeft],
      ["rugs", "Rugs", Sofa],
      ["bedding", "Bedding", BedDouble],
      ["cushions", "Cushions", Sofa],
      ["planters", "Planters", House],
      ["furniture", "Furniture", Sofa],
      ["storage", "Storage", Sofa],
    ],
  },
  {
    id: "kitchen",
    label: "Kitchen",
    icon: CookingPot,
    subcategories: [
      ["cookware", "Cookware", CookingPot],
      ["appliances", "Appliances", Utensils],
      ["dining", "Dining", Utensils],
      ["storage", "Storage", ShoppingBag],
      ["kitchen-tools", "Kitchen tools", CookingPot],
    ],
  },
  {
    id: "gadgets",
    label: "Gadgets",
    icon: Smartphone,
    subcategories: [
      ["mobile-accessories", "Mobile accessories", Smartphone],
      ["smartwatches", "Smartwatches", Watch],
      ["headphones", "Headphones", Headphones],
      ["speakers", "Speakers", AudioLines],
      ["smartphones", "Smartphones", Smartphone],
      ["gaming", "Gaming", Gamepad2],
      ["smart-home", "Smart home", House],
    ],
  },
  {
    id: "electronics",
    label: "Electronics",
    icon: Laptop,
    subcategories: [
      ["mobiles", "Mobiles", Smartphone],
      ["laptops", "Laptops", Laptop],
      ["televisions", "Televisions", Tv],
      ["cameras", "Cameras", Camera],
      ["audio", "Audio", AudioLines],
      ["computer-accessories", "Computer accessories", Monitor],
      ["tablets", "Tablets", Monitor],
    ],
  },
  {
    id: "other",
    label: "Other",
    icon: PanelsTopLeft,
    subcategories: [
      ["beauty", "Beauty", Sparkles],
      ["fragrances", "Fragrances", Heart],
      ["groceries", "Groceries", ShoppingBag],
      ["motorcycle", "Motorcycle", Monitor],
      ["skin-care", "Skin care", Heart],
      ["sports-accessories", "Sports accessories", Gamepad2],
      ["vehicles", "Vehicles", Monitor],
    ],
  },
];

export const normalizeCategoryValue = (value = "") =>
  String(value)
    .trim()
    .toLowerCase()
    .replace(/&/g, "and")
    .replace(/[\s_]+/g, "-");

export const formatCategoryLabel = (value = "") =>
  String(value)
    .split(/[-_ ]/)
    .filter(Boolean)
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
