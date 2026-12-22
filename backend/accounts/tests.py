from django.contrib.auth import get_user_model
from rest_framework.test import APITestCase


class AuthenticationApiTests(APITestCase):
    def test_register_login_and_me(self):
        email = "student@example.com"
        register = self.client.post(
            "/auth/register/",
            {"name": "Test Student", "email": email, "password": "StrongPass123!"},
            format="json",
        )
        self.assertEqual(register.status_code, 201)
        self.assertEqual(register.data["user"]["email"], email)
        self.assertTrue(get_user_model().objects.filter(email=email).exists())

        login = self.client.post(
            "/auth/login/",
            {"email": email, "password": "StrongPass123!"},
            format="json",
        )
        self.assertEqual(login.status_code, 200)
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {login.data['access']}")

        me = self.client.get("/auth/me/")
        self.assertEqual(me.status_code, 200)
        self.assertEqual(me.data["name"], "Test Student")

    def test_duplicate_email_is_rejected(self):
        payload = {"name": "Test Student", "email": "duplicate@example.com", "password": "StrongPass123!"}
        self.assertEqual(self.client.post("/auth/register/", payload, format="json").status_code, 201)
        duplicate = self.client.post("/auth/register/", payload, format="json")
        self.assertEqual(duplicate.status_code, 400)

    def test_profile_is_owned_and_completeness_is_server_calculated(self):
        user = get_user_model().objects.create_user(
            username="profile@example.com",
            email="profile@example.com",
            password="StrongPass123!",
            first_name="Profile Student",
        )
        from rest_framework_simplejwt.tokens import RefreshToken
        self.client.credentials(HTTP_AUTHORIZATION=f"Bearer {RefreshToken.for_user(user).access_token}")
        response = self.client.patch("/api/v1/profile/", {"college": "Government Polytechnic"}, format="json")
        self.assertEqual(response.status_code, 200)
        self.assertEqual(response.data["success"], True)
        self.assertNotEqual(response.data["data"]["profile_completeness"], 999)
        self.assertRegex(response.data["data"]["personal_id"], r"^STU-[A-HJ-NP-Z2-9]{10}$")

    def test_new_accounts_receive_unique_personal_ids(self):
        User = get_user_model()
        first = User.objects.create_user("first-id", email="first-id@example.com", password="StrongPass123!")
        second = User.objects.create_user("second-id", email="second-id@example.com", password="StrongPass123!")
        self.assertNotEqual(first.profile.personal_id, second.profile.personal_id)


class ContactFormTests(APITestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()

    def test_contact_message_is_saved(self):
        from .models import ContactMessage
        r = self.client.post("/api/v1/contact/", {"name": "Asha", "email": "asha@example.com", "subject": "Hi", "message": "I love Studify, thanks!"}, format="json")
        self.assertEqual(r.status_code, 201)
        self.assertEqual(ContactMessage.objects.count(), 1)

    def test_contact_rejects_bad_input_and_floods(self):
        bad = self.client.post("/api/v1/contact/", {"name": "", "email": "nope", "message": "short"}, format="json")
        self.assertEqual(bad.status_code, 400)
        for _ in range(5):
            self.client.post("/api/v1/contact/", {"name": "A", "email": "a@b.com", "message": "long enough message"}, format="json")
        self.assertEqual(self.client.post("/api/v1/contact/", {"name": "A", "email": "a@b.com", "message": "long enough message"}, format="json").status_code, 429)


class PasswordRuleTests(APITestCase):
    def _register(self, password):
        return self.client.post("/api/v1/auth/register/", {"name": "T", "email": f"{abs(hash(password))}@example.com", "password": password}, format="json")

    def test_each_rule_is_required(self):
        for bad in ("ALLCAPS1!", "alllower1!", "NoNumber!!", "NoSpecial123"):
            self.assertEqual(self._register(bad).status_code, 400, bad)

    def test_short_and_common_passwords_are_refused(self):
        for bad in ("Aa1!", "Password1!"):
            self.assertEqual(self._register(bad).status_code, 400, bad)
        self.assertEqual(self._register("Tg7!vq2#Lm").status_code, 201)


class LoginLockoutTests(APITestCase):
    def setUp(self):
        from django.core.cache import cache
        cache.clear()
        get_user_model().objects.create_user("owner@example.com", "owner@example.com", "Right1!pass")
        get_user_model().objects.create_user("other@example.com", "other@example.com", "Right1!pass")

    def login(self, email, password, ip="1.1.1.1"):
        return self.client.post("/api/v1/auth/login/", {"email": email, "password": password}, format="json", REMOTE_ADDR=ip)

    def test_five_wrong_passwords_pause_that_email_from_that_ip(self):
        for _ in range(5):
            self.assertEqual(self.login("owner@example.com", "wrong").status_code, 400)
        blocked = self.login("owner@example.com", "Right1!pass")  # even the right password is refused while paused
        self.assertEqual(blocked.status_code, 429)
        self.assertEqual(blocked["Retry-After"], "900")
        self.assertIn("15 minutes", blocked.json()["detail"])

    def test_a_stranger_cannot_lock_the_real_owner_out(self):
        for _ in range(5):
            self.login("owner@example.com", "wrong", ip="6.6.6.6")
        self.assertEqual(self.login("owner@example.com", "Right1!pass", ip="9.9.9.9").status_code, 200)

    def test_other_accounts_and_success_are_not_affected(self):
        for _ in range(4):
            self.login("owner@example.com", "wrong")
        self.assertEqual(self.login("owner@example.com", "Right1!pass").status_code, 200)  # success resets the counter
        for _ in range(4):
            self.login("owner@example.com", "wrong")
        self.assertEqual(self.login("other@example.com", "Right1!pass").status_code, 200)
        self.assertEqual(self.login("owner@example.com", "Right1!pass").status_code, 200)

    def test_one_ip_guessing_many_accounts_is_paused(self):
        for i in range(40):
            self.login(f"nobody{i}@example.com", "wrong", ip="7.7.7.7")
        self.assertEqual(self.login("owner@example.com", "Right1!pass", ip="7.7.7.7").status_code, 429)
