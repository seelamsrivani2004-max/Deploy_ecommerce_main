from django.shortcuts import render, get_object_or_404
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



class CartView(APIView):
    permission_classes = [IsAuthenticated]
    def get(self, request):
        # get or create the cart for logged in user
        cart, created = Cart.objects.get_or_create(user=request.user)
        serializer = CartSerializer(cart)
        return Response(serializer.data)
        

class AddToCartView(APIView):
    permission_classes = [IsAuthenticated]

    def post(self, request):
        # take the input
        product_id = request.data.get('product_id')
        quantity = request.data.get('quantity') # 2

        if not product_id:
            return Response({'error': 'product_id is required'})
        
        # get the product
        product = get_object_or_404(Product, id=product_id, is_active=True)
        size = request.data.get("size") or ""
        color = request.data.get("color") or ""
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
        
        # get or create the cart
        cart, _ = Cart.objects.get_or_create(user=request.user)

        # get or create cartitem
        item, created = CartItem.objects.get_or_create(
            cart=cart,
            product=product,
            size=size,
            color=color,
        )

        if not created: # cart item already exist
            # item.quantity = item.quantity + quantity
            item.quantity += int(quantity)
            item.save()
        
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
        for guest_item in guest_items:
            if not isinstance(guest_item, dict):
                return Response(
                    {"error": "Each cart item must be an object."},
                    status=status.HTTP_400_BAD_REQUEST,
                )

            product_id = guest_item.get("product_id")
            quantity = guest_item.get("quantity")
            size = guest_item.get("size") or ""
            color = guest_item.get("color") or ""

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

            validated_items.append((product, quantity, size, color))

        cart, _ = Cart.objects.get_or_create(user=request.user)
        for product, quantity, size, color in validated_items:
            item, created = CartItem.objects.get_or_create(
                cart=cart,
                product=product,
                size=size,
                color=color,
            )
            if not created:
                item.quantity += quantity
                item.save(update_fields=["quantity"])
            elif quantity != item.quantity:
                item.quantity = quantity
                item.save(update_fields=["quantity"])

        return Response(CartSerializer(cart).data, status=status.HTTP_200_OK)


class ManageCartItemView(APIView):
    permission_classes = [IsAuthenticated]

    def patch(self, request, item_id):
        # validate
        if 'change' not in request.data:
            return Response({"error": "Provide 'change' field"})
        
        change = int(request.data.get('change')) # +1 or -1

        item = get_object_or_404(CartItem, pk=item_id, cart__user=request.user)
        product = item.product

        # for adding, check the stock
        if change > 0: # change = 1
            if item.quantity + change > product.stock:
                return Response({'error': 'Not enough stock'})
            
        new_qty = item.quantity + change # change can be +1 or -1

        if new_qty <= 0:
            # remove item from cart
            item.delete()
            return Response({'success': 'Item removed'})
        
        # save the new quantity
        item.quantity = new_qty
        item.save()
        serializer = CartItemSerializer(item)
        return Response(serializer.data, status=status.HTTP_200_OK)
        
    def delete(self, request, item_id):
        item = get_object_or_404(CartItem, pk=item_id, cart__user=request.user)
        item.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
            
        