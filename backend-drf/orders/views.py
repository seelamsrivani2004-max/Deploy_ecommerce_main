import logging

from django.db import transaction
from django.shortcuts import get_object_or_404
from rest_framework.views import APIView
from rest_framework.permissions import IsAuthenticated
from carts.models import Cart
from rest_framework.response import Response
from .models import Order, OrderItem
from .serializers import OrderSerializer
from rest_framework import status
from .utils import send_order_notification
from rest_framework.generics import ListAPIView, RetrieveAPIView

logger = logging.getLogger(__name__)


def send_order_notification_safely(order):
    try:
        send_order_notification(order)
    except Exception:
        # Email is noncritical; it must not turn a committed order into a failed response.
        logger.exception("Could not send confirmation email for order %s.", order.id)


class PlaceOrderView(APIView):
    permission_classes = [IsAuthenticated]

    @transaction.atomic
    def post(self, request):
        shipping_address = request.data.get("shippingAddress")
        if not isinstance(shipping_address, dict):
            return Response(
                {"error": "Shipping address is required."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        address_field_limits = {
            "phone": 15,
            "address": 200,
            "city": 20,
            "state": 20,
            "zipCode": 10,
        }
        normalized_address = {}
        for field, max_length in address_field_limits.items():
            value = shipping_address.get(field)
            if (
                not isinstance(value, str)
                or not value.strip()
                or len(value) > max_length
            ):
                return Response(
                    {"error": "Complete all shipping address fields."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            normalized_address[field] = value.strip()

        payment_method = request.data.get("payment_method")
        if not isinstance(payment_method, str) or payment_method not in {
            choice[0] for choice in Order.PAYMENT_METHOD_CHOICES
        }:
            return Response(
                {"error": "Choose a valid payment method."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        cart, _ = Cart.objects.get_or_create(user=request.user)
        cart_items = list(
            cart.items.select_related("product").select_for_update()
        )
        if not cart_items:
            return Response(
                {"error": "Cart is empty."},
                status=status.HTTP_400_BAD_REQUEST,
            )

        for item in cart_items:
            if not item.product.is_active:
                return Response(
                    {"details": f"{item.product.name} is no longer available."},
                    status=status.HTTP_400_BAD_REQUEST,
                )
            if item.product.stock < item.quantity:
                details = (
                    f"{item.product.name} is out of stock."
                    if item.product.stock == 0
                    else (
                        f"The requested quantity for {item.product.name} "
                        "is unavailable."
                    )
                )
                return Response(
                    {"details": details},
                    status=status.HTTP_400_BAD_REQUEST,
                )

        order = Order.objects.create(
            user=request.user,
            subtotal=cart.subtotal,
            tax_amount=cart.tax_amount,
            grand_total=cart.grand_total,
            status="CONFIRMED",
            payment_method=payment_method,
            payment_status="PAID" if payment_method == "DEMO_CARD" else "PENDING",
            address=normalized_address["address"],
            phone=normalized_address["phone"],
            city=normalized_address["city"],
            state=normalized_address["state"],
            zip_code=normalized_address["zipCode"],
        )

        for item in cart_items:
            item.product.stock -= item.quantity
            item.product.save(update_fields=["stock", "updated_at"])
            OrderItem.objects.create(
                order=order,
                product=item.product,
                quantity=item.quantity,
                size=item.size,
                color=item.color,
                price=item.product.price,
                total_price=item.total_price,
            )

        cart.items.all().delete()

        transaction.on_commit(lambda: send_order_notification_safely(order))
        serializer = OrderSerializer(order)
        return Response(serializer.data, status=status.HTTP_201_CREATED)
    

class MyOrdersView(ListAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = OrderSerializer

    def get_queryset(self):
        return Order.objects.filter(user=self.request.user)
    

class OrderDetailView(RetrieveAPIView):
    permission_classes = [IsAuthenticated]
    serializer_class = OrderSerializer

    def get_object(self):
        pk = self.kwargs.get('pk')
        order = get_object_or_404(Order, pk=pk, user=self.request.user)
        return order