import pytest
from rest_framework.test import APIClient

from products.models import Product


@pytest.fixture
def api_client():
    return APIClient()


@pytest.fixture
def normal_user(db, django_user_model):
    return django_user_model.objects.create_user(
        username="pytest-customer",
        email="pytest-customer@example.com",
        password="CustomerPassword123!",
    )


@pytest.fixture
def authenticated_client(api_client, normal_user):
    api_client.force_authenticate(user=normal_user)
    return api_client


@pytest.fixture
def admin_client(api_client, django_user_model, db):
    admin = django_user_model.objects.create_superuser(
        username="pytest-admin",
        email="pytest-admin@example.com",
        password="AdminPassword123!",
    )
    api_client.force_authenticate(user=admin)
    return api_client


@pytest.fixture
def sample_product(db):
    return Product.objects.create(
        name="Pytest sample product",
        description="A product used by backend API tests.",
        category="gadgets",
        subcategory="smartphones",
        sizes=["M", "L"],
        colors=["Blue", "Red"],
        price="25.00",
        stock=5,
        tax_percent="10.00",
    )


@pytest.fixture
def temporary_media_root(settings, tmp_path):
    settings.MEDIA_ROOT = tmp_path
    return tmp_path
