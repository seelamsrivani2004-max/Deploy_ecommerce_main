from django.test import TestCase
from django.contrib.auth import get_user_model
from rest_framework.test import APIClient


class ProfileAndPasswordTests(TestCase):
    def setUp(self):
        self.user = get_user_model().objects.create_user(
            username="profile-customer",
            email="profile-customer@example.com",
            password="CurrentPassword987!",
        )
        self.client = APIClient()
        self.client.force_authenticate(user=self.user)

    def test_profile_can_be_edited_and_password_change_checks_current_password(self):
        profile_response = self.client.patch(
            "/api/v1/profile/",
            {
                "username": "updated-customer",
                "email": "updated-customer@example.com",
                "first_name": "Updated",
                "last_name": "Customer",
            },
            format="json",
        )
        self.assertEqual(profile_response.status_code, 200)
        self.assertEqual(profile_response.data["email"], "updated-customer@example.com")

        bad_password_response = self.client.post(
            "/api/v1/profile/change-password/",
            {
                "current_password": "wrong-password",
                "new_password": "NewSecurePassword987!",
                "confirm_password": "NewSecurePassword987!",
            },
            format="json",
        )
        self.assertEqual(bad_password_response.status_code, 400)

        password_response = self.client.post(
            "/api/v1/profile/change-password/",
            {
                "current_password": "CurrentPassword987!",
                "new_password": "NewSecurePassword987!",
                "confirm_password": "NewSecurePassword987!",
            },
            format="json",
        )
        self.assertEqual(password_response.status_code, 200)
        self.user.refresh_from_db()
        self.assertTrue(self.user.check_password("NewSecurePassword987!"))
