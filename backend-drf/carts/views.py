from django.shortcuts import get_object_or_404
from django.db import transaction
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from .models import Cart, CartItem
from rest_framework.response import Response
from .serializers import CartSerializer, CartItemSerializer
from products.models import Product
from rest_framework import status


def validate_product_options(product, size, color):
    for option_name, selected_option in (("sizes", size), ("colors", color)):
        available_options = getattr(product, option_name)
        if available_options and selected_option not in available_options:
            return f"Select a valid {option_name[:-1]} for {product.name}."
        if not available_options and selected_option:
            return f"{product.name} does not have {option_name} options."
    return None


def parse_integer(value):
    if isinstance(value, bool):
        return None
    if isinstance(value, int):
        return value
    if isinstance(value, str):
        value = value.strip()
        if value and value.lstrip("+-").isdigit():
            return int(value)
    return None


def parse_positive_integer(value):
    number = parse_integer(value)
    return number if number is not None and number > 0 else None



class CartView(APIView):
    permission_classes = [IsAuthenticated]

    def get(self, request):
        cart, _ = Cart.objects.get_or_create(user=request.user)
        serializer = CartSerializer(cart)
        return Response(serializer.data)


class AddToCartView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        product_id = parse_positive_integer(request.data.get("product_id"))
        quantity = parse_positive_integer(request.data.get("quantity"))

        if product_id is None:
            return Response(
                {"error": "A valid product_id is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )
        if quantity is None:
            return Response(
                {"error": "Quantity must be a positive whole number."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        product = get_object_or_404(
            Product.objects.select_for_update(),
            id=product_id,
            is_active=True,
        )
        size = request.data.get("size", "")
        color = request.data.get("color", "")
        size = "" if size is None else size
        color = "" if color is None else color
        if not isinstance(size, str) or not isinstance(color, str):
            return Response(
                {"error": "Size and color selections must be strings."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        option_error = validate_product_options(product, size, color)
        if option_error:
            return Response(
                {"error": option_error},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cart, _ = Cart.objects.get_or_create(user=request.user)
        item = CartItem.objects.select_for_update().filter(
            cart=cart,
            product=product,
            size=size,
            color=color,
        ).first()
        current_quantity = item.quantity if item else 0
        if current_quantity + quantity > product.stock:
            return Response(
                {"error": "The requested quantity exceeds available stock."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        item, created = CartItem.objects.get_or_create(
            cart=cart,
            product=product,
            size=size,
            color=color,
            defaults={"quantity": quantity},
        )
        if not created:
            item.quantity += quantity
            item.save(update_fields=["quantity"])

        serializer = CartSerializer(cart)
        return Response(serializer.data, status=status.HTTP_200_OK)


class MergeGuestCartView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        guest_items = request.data.get("items")
        if not isinstance(guest_items, list):
            return Response(
                {"error": "items must be a list."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        validated_items = []
        cart = Cart.objects.filter(user=request.user).first()
        existing_quantities = {}
        if cart:
            for item in cart.items.values(
                "product_id",
                "size",
                "color",
                "quantity",
            ):
                item_key = (item["product_id"], item["size"], item["color"])
                existing_quantities[item_key] = (
                    existing_quantities.get(item_key, 0) + item["quantity"]
                )
        projected_quantities = {}

        for guest_item in guest_items:
            if not isinstance(guest_item, dict):
                return Response(
                    {"error": "Each cart item must be an object."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            product_id = guest_item.get("product_id")
            quantity = guest_item.get("quantity")
            size = guest_item.get("size", "")
            color = guest_item.get("color", "")
            size = "" if size is None else size
            color = "" if color is None else color

            if (
                not isinstance(product_id, int)
                or isinstance(product_id, bool)
                or product_id < 1
                or not isinstance(quantity, int)
                or isinstance(quantity, bool)
                or quantity < 1
                or not isinstance(size, str)
                or not isinstance(color, str)
            ):
                return Response(
                    {"error": "Cart quantity, size, or color is invalid."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            product = Product.objects.filter(
                id=product_id,
                is_active=True,
            ).first()
            if not product:
                return Response(
                    {"error": "A product in the cart is no longer available."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            option_error = validate_product_options(product, size, color)
            if option_error:
                return Response(
                    {"error": option_error},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            item_key = (product.id, size, color)
            quantity_in_cart = existing_quantities.get(item_key, 0)
            quantity_in_request = projected_quantities.get(item_key, 0)
            if quantity_in_cart + quantity_in_request + quantity > product.stock:
                return Response(
                    {"error": "A cart item exceeds available stock."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            projected_quantities[item_key] = quantity_in_request + quantity
            validated_items.append((product, quantity, size, color))

        if cart is None:
            cart, _ = Cart.objects.get_or_create(user=request.user)
        for product, quantity, size, color in validated_items:
            item, created = CartItem.objects.get_or_create(
                cart=cart,
                product=product,
                size=size,
                color=color,
                defaults={"quantity": quantity},
            )
            if not created:
                item.quantity += quantity
                item.save(update_fields=["quantity"])

        return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)


class ManageCartItemView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, item_id):
        if "change" not in request.data:
            return Response(
                {"error": "Provide 'change' field."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        change = parse_integer(request.data.get("change"))
        if change is None:
            return Response(
                {"error": "Change must be a whole number."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        item = get_object_or_404(CartItem, pk=item_id, cart__user=request.user)
        product = item.product

        if change > 0:
            if item.quantity + change > product.stock:
                return Response(
                    {"error": "The requested quantity exceeds available stock."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        new_qty = item.quantity + change

        if new_qty <= 0:
            item.delete()
            return Response({"success": "Item removed"})

        item.quantity = new_qty
        item.save(update_fields=["quantity"])
        serializer = CartItemSerializer(item)
        return Response(serializer.data, status=status.HTTP_200_OK)

    def delete(self, request, item_id):
        item = get_object_or_404(CartItem, pk=item_id, cart__user=request.user)
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)