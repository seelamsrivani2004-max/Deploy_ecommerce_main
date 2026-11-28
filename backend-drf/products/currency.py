from decimal import Decimal, ROUND_HALF_UP

from django.conf import settings


def usd_to_inr(amount):
    return (amount * settings.USD_TO_INR_RATE).quantize(
        Decimal("0.01"),
        rounding=ROUND_HALF_UP,
    )
