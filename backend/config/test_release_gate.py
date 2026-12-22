"""Release gate: the security behaviour, exercised through real API requests with really signed tokens."""
import tempfile
import time

import jwt
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.uploadedfile import SimpleUploadedFile
from django.test import override_settings
from rest_framework.test import APITestCase

from accounts.models import ExternalIdentity

User = get_user_model()
URL, SECRET = "https://project.supabase.test", "release-gate-signing-secret-0123456789abcdef"
PASSWORD = "Tg7!vq2#Lm-zk"


def supabase(sub, email, provider="google", verified=True, aal="aal1", secret=SECRET, ttl=300):
    claims = {"sub": sub, "email": email, "aud": "authenticated", "iss": f"{URL}/auth/v1", "exp": int(time.time()) + ttl,
              "aal": aal, "app_metadata": {"provider": provider}, "user_metadata": {"email_verified": verified}}
    return jwt.encode(claims, secret, algorithm="HS256")


class Base(APITestCase):
    def setUp(self):
        cache.clear()

    def register(self, email, name="Mira Shah", password=PASSWORD):
        return self.client.post("/api/v1/auth/register/", {"name": name, "email": email, "password": password}, format="json")

    def login(self, email, password=PASSWORD):
        return self.client.post("/api/v1/auth/login/", {"email": email, "password": password}, format="json")

    def me(self, token):
        return self.client.get("/api/v1/auth/me/", HTTP_AUTHORIZATION=f"Bearer {token}")


@override_settings(SUPABASE_URL=URL, SUPABASE_JWT_SECRET=SECRET, REQUIRE_VERIFIED_EMAIL=True)
class AccountLinkingTests(Base):
    def test_owner_sign_in_locks_out_whoever_registered_their_email(self):
        attacker = self.register("owner@example.com").data["access"]
        self.assertEqual(self.me(attacker).status_code, 200)
        self.assertEqual(self.me(supabase("real", "owner@example.com")).status_code, 200)
        self.assertEqual(self.login("owner@example.com").status_code, 400)
        self.assertEqual(self.me(attacker).status_code, 401)
        self.assertEqual(User.objects.filter(email="owner@example.com").count(), 1)

    def test_account_linked_before_the_fix_is_cleaned_up(self):
        user = User.objects.create_user("old@example.com", "old@example.com", PASSWORD)
        ExternalIdentity.objects.create(user=user, uid="earlier")
        self.assertEqual(self.me(supabase("earlier", "old@example.com")).status_code, 200)
        self.assertEqual(self.login("old@example.com").status_code, 400)

    def test_unverified_address_changes_nothing(self):
        self.register("victim@example.com")
        self.assertEqual(self.me(supabase("x", "victim@example.com", provider="email", verified=False)).status_code, 401)
        self.assertEqual(self.login("victim@example.com").status_code, 200)

    def test_staff_password_is_kept(self):
        User.objects.create_user("boss", "boss@example.com", PASSWORD, is_staff=True)
        self.me(supabase("boss", "boss@example.com"))
        self.assertTrue(User.objects.get(username="boss").check_password(PASSWORD))

    def test_forged_and_expired_tokens_are_refused(self):
        self.assertEqual(self.me(supabase("a", "a@example.com", secret="f" * 48)).status_code, 401)
        self.assertEqual(self.me(supabase("a", "a@example.com", ttl=-60)).status_code, 401)

    def test_second_factor_cannot_be_skipped(self):
        User.objects.create_user("staff@example.com", "staff@example.com", PASSWORD, is_staff=True)
        legacy = self.login("staff@example.com").data["access"]
        self.assertEqual(self.me(supabase("s", "staff@example.com", aal="aal2")).status_code, 200)
        self.assertEqual(self.me(supabase("s", "staff@example.com", aal="aal1")).status_code, 403)
        self.assertEqual(self.me(legacy).status_code, 403)
        self.assertEqual(self.login("staff@example.com").status_code, 400)


class PasswordApiTests(Base):
    def test_weak_passwords_are_refused_with_a_reason(self):
        for bad in ("Aa1!", "P@ssw0rd", "Mirashah1!"):
            r = self.register("mira.shah@example.com", password=bad)
            self.assertEqual(r.status_code, 400, bad)
            self.assertIn("password", r.data)
        self.assertEqual(self.register("mira.shah@example.com").status_code, 201)


@override_settings(MEDIA_ROOT=tempfile.mkdtemp())
class PaperDownloadTests(Base):
    def test_download_permissions(self):
        owner, other = (User.objects.create_user(n, f"{n}@example.com", PASSWORD) for n in ("own", "oth"))
        self.client.force_authenticate(owner)
        made = self.client.post("/api/v1/papers/", {"title": "T", "subject": "S", "source": "me", "rights_confirmed": "true",
                                                    "file": SimpleUploadedFile("p.pdf", b"%PDF-1.4 gate", "application/pdf")}, format="multipart")
        self.assertEqual(made.status_code, 201, made.data)
        url = f"/api/v1/papers/{made.data['id']}/download/"
        r = self.client.get(url)
        self.assertEqual((r.status_code, b"".join(r.streaming_content)), (200, b"%PDF-1.4 gate"))
        self.client.force_authenticate(other)
        self.assertEqual(self.client.get(url).status_code, 404)  # still pending review
        self.client.force_authenticate(None)
        self.assertEqual(self.client.get(url).status_code, 401)
        from learning.models import PaperItem
        PaperItem.objects.update(status="approved")
        self.client.force_authenticate(other)
        r = self.client.get(url)
        self.assertEqual(r.status_code, 200)
        r.close()


@override_settings(VAPID_PUBLIC_KEY="pub", VAPID_PRIVATE_KEY="priv")
class PushSubscriptionTests(Base):
    def subscribe(self, endpoint):
        return self.client.post("/api/v1/connect/push/subscription/", {"endpoint": endpoint, "keys": {"p256dh": "k", "auth": "a"}}, format="json")

    def test_internal_targets_refused_and_count_capped(self):
        from connect.models import PushSubscription
        self.client.force_authenticate(User.objects.create_user("pu", "pu@example.com", PASSWORD))
        for bad in ("https://127.0.0.1/a", "https://169.254.169.254/a", "https://localhost/a", "http://push.example/a"):
            self.assertEqual(self.subscribe(bad).status_code, 400, bad)
        for n in range(21):
            self.assertEqual(self.subscribe(f"https://push.example/{n}").status_code, 201)
        self.assertEqual(PushSubscription.objects.count(), 20)


class AdminLockoutTests(Base):
    def test_sixth_wrong_admin_password_is_blocked(self):
        data = {"username": "root", "password": "wrong"}
        for _ in range(5):
            self.assertEqual(self.client.post("/admin/login/", data).status_code, 200)
        self.assertEqual(self.client.post("/admin/login/", data).status_code, 429)


# Nothing listens on port 1, so this is a real connection failure through the real redis client.
@override_settings(CACHES={"default": {"BACKEND": "config.cache.ResilientRedisCache", "LOCATION": "redis://127.0.0.1:1/0"}})
class RedisOutageTests(Base):
    def test_api_keeps_working_and_lockout_still_applies(self):
        self.assertEqual(self.register("r@example.com").status_code, 201)
        for _ in range(5):
            self.assertEqual(self.login("r@example.com", "Wrong-Pass1!").status_code, 400)
        self.assertEqual(self.login("r@example.com").status_code, 429)
