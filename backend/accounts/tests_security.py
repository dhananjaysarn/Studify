from unittest.mock import patch

import jwt
from django.contrib.auth import get_user_model
from django.core.management import call_command
from django.core.management.base import CommandError
from django.test import override_settings
from rest_framework.test import APITestCase

from .models import AuditLog, ExternalIdentity, Role, UserRole

User = get_user_model()
URL = "https://proj.supabase.co"
AAL2 = {"aal": "aal2"}


def tok(uid="u1"):
    """Unsigned-in-spirit token: only its issuer matters, verification is patched like Google's keys would be."""
    return jwt.encode({"iss": f"{URL}/auth/v1", "sub": uid}, "x", algorithm="HS256")


def claims(uid="u1", email="a@x.com", provider="google", aal="aal1", email_verified=True):
    return {"sub": uid, "email": email, "aal": aal, "app_metadata": {"provider": provider},
            "user_metadata": {"full_name": "A Student", "email_verified": email_verified}}


@override_settings(SUPABASE_URL=URL, REQUIRE_VERIFIED_EMAIL=True)
class SupabaseAuthTests(APITestCase):
    def me(self, c, token=None):
        with patch("accounts.supabase_auth.verify_supabase_token", return_value=c):
            return self.client.get("/api/v1/auth/me/", HTTP_AUTHORIZATION=f"Bearer {token or tok(c['sub'])}")

    def test_valid_token_creates_student_once(self):
        r = self.me(claims())
        self.assertEqual(r.status_code, 200)
        self.assertEqual(r.data["role"], "student")
        self.me(claims())
        self.assertEqual(ExternalIdentity.objects.count(), 1)

    def test_bad_signature_rejected(self):
        with patch("accounts.supabase_auth.verify_supabase_token", side_effect=ValueError("bad")):
            r = self.client.get("/api/v1/auth/me/", HTTP_AUTHORIZATION=f"Bearer {tok()}")
        self.assertEqual(r.status_code, 401)

    def test_unverified_email_signup_rejected(self):
        self.assertEqual(self.me(claims("u2", "b@x.com", provider="email", email_verified=False)).status_code, 401)

    def test_unverified_email_never_links_existing_account(self):
        User.objects.create_user("victim", email="v@x.com", password="pw12345678")
        self.me(claims("evil", "v@x.com", provider="github", email_verified=False))
        self.assertFalse(ExternalIdentity.objects.filter(user__username="victim").exists())

    def test_legacy_login_still_works_and_anonymous_is_401(self):
        self.assertEqual(self.client.get("/api/v1/auth/me/").status_code, 401)
        reg = self.client.post("/api/v1/auth/register/", {"name": "Old", "email": "old@x.com", "password": "StrongPass#123"}, format="json")
        self.assertEqual(self.client.get("/api/v1/auth/me/", HTTP_AUTHORIZATION=f"Bearer {reg.data['access']}").status_code, 200)

    def test_once_mfa_used_password_only_tokens_are_refused(self):
        self.assertEqual(self.me(claims(aal="aal1")).status_code, 200)       # no MFA yet: fine
        self.assertEqual(self.me(claims(aal="aal2")).status_code, 200)       # passes a second factor
        r = self.me(claims(aal="aal1"))                                      # stolen password / aal1 token
        self.assertEqual(r.status_code, 403)
        self.assertEqual(r.data["detail"].code, "mfa_required")
        self.assertEqual(self.me(claims(aal="aal2")).status_code, 200)

    def test_mfa_off_needs_aal2_and_is_audited(self):
        self.me(claims(aal="aal2"))
        with patch("accounts.supabase_auth.verify_supabase_token", return_value=claims(aal="aal2")):
            r = self.client.post("/api/v1/auth/security/mfa-off/", HTTP_AUTHORIZATION=f"Bearer {tok()}")
        self.assertEqual(r.status_code, 200)
        self.assertFalse(ExternalIdentity.objects.get(uid="u1").mfa_required)
        self.assertTrue(AuditLog.objects.filter(action="mfa_requirement_removed").exists())

    def test_staff_cannot_turn_mfa_off(self):
        self.me(claims(aal="aal2"))
        UserRole.objects.filter(user__external_identity__uid="u1").update(role=Role.ADMIN)
        with patch("accounts.supabase_auth.verify_supabase_token", return_value=claims(aal="aal2")):
            r = self.client.post("/api/v1/auth/security/mfa-off/", HTTP_AUTHORIZATION=f"Bearer {tok()}")
        self.assertEqual(r.status_code, 403)


@override_settings(SUPABASE_URL=URL)
class PrivilegedMfaAndRoleTests(APITestCase):
    def make(self, name, role):
        u = User.objects.create_user(name, email=f"{name}@x.com", password="pw12345678")
        UserRole.objects.create(user=u, role=role)
        return u

    def setUp(self):
        self.student = self.make("stud", Role.STUDENT)
        self.admin = self.make("adm", Role.ADMIN)
        self.root = self.make("root", Role.SUPER_ADMIN)

    def as_(self, user, aal="aal2"):
        self.client.force_authenticate(user, token={"aal": aal})

    def patch_role(self, actor, target, role, aal="aal2"):
        self.as_(actor, aal)
        return self.client.patch(f"/api/v1/admin/users/{target.id}/role/", {"role": role}, format="json")

    def test_admin_without_second_factor_is_blocked(self):
        self.assertEqual(self.patch_role(self.admin, self.student, Role.MODERATOR, aal="aal1").status_code, 403)
        self.client.force_authenticate(self.admin)  # e.g. legacy password login has no verified claims
        self.assertEqual(self.client.get("/api/v1/admin/users/").status_code, 403)

    def test_student_cannot_use_admin_api(self):
        self.as_(self.student)
        self.assertEqual(self.client.get("/api/v1/admin/users/").status_code, 403)
        self.assertEqual(self.patch_role(self.student, self.student, Role.ADMIN).status_code, 403)

    def test_admin_can_make_moderator_audited(self):
        self.assertEqual(self.patch_role(self.admin, self.student, Role.MODERATOR).status_code, 200)
        self.assertTrue(AuditLog.objects.filter(action="role_changed", target_user=self.student, actor=self.admin).exists())

    def test_admin_cannot_escalate_or_touch_super_admin(self):
        self.assertEqual(self.patch_role(self.admin, self.student, Role.ADMIN).status_code, 403)
        self.assertEqual(self.patch_role(self.admin, self.root, Role.STUDENT).status_code, 403)
        self.assertEqual(UserRole.objects.get(user=self.root).role, Role.SUPER_ADMIN)
        self.assertTrue(AuditLog.objects.filter(action="role_change_denied").exists())

    def test_super_admin_grants_admin_but_not_self_change(self):
        self.assertEqual(self.patch_role(self.root, self.student, Role.ADMIN).status_code, 200)
        self.assertEqual(self.patch_role(self.root, self.root, Role.STUDENT).status_code, 403)

    def test_audit_log_staff_only(self):
        self.as_(self.student)
        self.assertEqual(self.client.get("/api/v1/admin/audit-logs/").status_code, 403)
        self.as_(self.admin)
        self.assertEqual(self.client.get("/api/v1/admin/audit-logs/").status_code, 200)

    def test_bootstrap_super_admin_once_no_password(self):
        UserRole.objects.filter(role=Role.SUPER_ADMIN).delete()
        call_command("bootstrap_super_admin", email="boss@x.com")
        boss = User.objects.get(email="boss@x.com")
        self.assertFalse(boss.has_usable_password())
        with self.assertRaises(CommandError):
            call_command("bootstrap_super_admin", email="other@x.com")
