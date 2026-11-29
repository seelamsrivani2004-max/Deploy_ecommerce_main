def test_registration_and_jwt_login(api_client, django_user_model, db):
    weak_password_registration = api_client.post(
        "/api/v1/register/",
        {
            "email": "weak-password@example.com",
            "username": "weak-password",
            "password": "password",
        },
        format="json",
    )
    assert weak_password_registration.status_code == 400
    assert not django_user_model.objects.filter(
        email="weak-password@example.com"
    ).exists()

    invalid_registration = api_client.post(
        "/api/v1/register/",
        {"email": "new-customer@example.com", "username": "new-customer"},
        format="json",
    )
    assert invalid_registration.status_code == 400

    registration = api_client.post(
        "/api/v1/register/",
        {
            "email": "new-customer@example.com",
            "username": "new-customer",
            "password": "CustomerPassword123!",
        },
        format="json",
    )
    assert registration.status_code == 201
    assert django_user_model.objects.filter(
        email="new-customer@example.com"
    ).exists()
    assert "password" not in registration.data

    login = api_client.post(
        "/api/v1/token/",
        {
            "email": "new-customer@example.com",
            "password": "CustomerPassword123!",
        },
        format="json",
    )
    assert login.status_code == 200
    assert login.data["access"]
    assert login.data["refresh"]

    wrong_password = api_client.post(
        "/api/v1/token/",
        {
            "email": "new-customer@example.com",
            "password": "wrong-password",
        },
        format="json",
    )
    assert wrong_password.status_code == 401


def test_protected_profile_and_password_endpoints(api_client, normal_user, db):
    protected_requests = (
        ("get", "/api/v1/profile/", None),
        ("post", "/api/v1/profile/change-password/", {}),
        ("get", "/api/v1/cart/", None),
        ("get", "/api/v1/orders/", None),
    )
    for method, url, data in protected_requests:
        if method == "get":
            response = api_client.get(url)
        else:
            response = api_client.post(url, data, format="json")
        assert response.status_code == 401, url

    api_client.force_authenticate(user=normal_user)
    profile_update = api_client.patch(
        "/api/v1/profile/",
        {"first_name": "Test", "last_name": "Customer"},
        format="json",
    )
    assert profile_update.status_code == 200
    assert profile_update.data["first_name"] == "Test"

    invalid_password = api_client.post(
        "/api/v1/profile/change-password/",
        {
            "current_password": "wrong-password",
            "new_password": "NewSecurePassword987!",
            "confirm_password": "NewSecurePassword987!",
        },
        format="json",
    )
    assert invalid_password.status_code == 400

    password_change = api_client.post(
        "/api/v1/profile/change-password/",
        {
            "current_password": "CustomerPassword123!",
            "new_password": "NewSecurePassword987!",
            "confirm_password": "NewSecurePassword987!",
        },
        format="json",
    )
    assert password_change.status_code == 200
    normal_user.refresh_from_db()
    assert normal_user.check_password("NewSecurePassword987!")
