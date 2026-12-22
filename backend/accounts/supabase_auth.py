"""Supabase Auth for DRF.

Supabase signs every session token (JWT). Django verifies the signature, issuer, audience and expiry itself,
so the frontend can never claim an identity it does not hold. Tokens that are not Supabase tokens return None,
which lets the original email/password JWT login keep working.

Multi-factor: Supabase puts `aal` ("aal1" password/OAuth only, "aal2" second factor passed) in the token.
Policy enforced here and in permissions.py:
  * once a user has ever passed a second factor, aal1 tokens are refused for them;
  * admin, super admin and moderator actions always need aal2.
"""
import jwt
from django.conf import settings
from django.contrib.auth import get_user_model
from django.db import transaction
from django.utils import timezone
from jwt import PyJWKClient
from rest_framework import authentication, exceptions

from .models import ExternalIdentity, Role, UserRole

User = get_user_model()
ALGS = ("ES256", "RS256", "HS256")  # never "none"
_jwks_client = None


def _issuer() -> str:
    return f"{settings.SUPABASE_URL.rstrip('/')}/auth/v1"


def verify_supabase_token(token: str) -> dict:
    """Replaceable in tests. Raises ValueError for any invalid token."""
    global _jwks_client
    try:
        alg = jwt.get_unverified_header(token).get("alg")
        if alg not in ALGS:
            raise ValueError("unsupported algorithm")
        if alg == "HS256":
            if not settings.SUPABASE_JWT_SECRET:
                raise ValueError("HS256 token but no SUPABASE_JWT_SECRET configured")
            key = settings.SUPABASE_JWT_SECRET
        else:
            _jwks_client = _jwks_client or PyJWKClient(f"{_issuer()}/.well-known/jwks.json", cache_keys=True)
            key = _jwks_client.get_signing_key_from_jwt(token).key
        return jwt.decode(token, key, algorithms=[alg], audience="authenticated", issuer=_issuer(), options={"require": ["exp", "sub"]})
    except jwt.PyJWTError as exc:
        raise ValueError(str(exc)) from exc


def _looks_like_supabase(token: str) -> bool:
    try:
        return jwt.decode(token, options={"verify_signature": False}).get("iss") == _issuer()
    except jwt.PyJWTError:
        return False


class SupabaseAuthentication(authentication.BaseAuthentication):
    keyword = "bearer"

    def authenticate_header(self, request):
        return 'Bearer realm="api"'  # makes DRF answer 401 (not 403) when credentials are missing/invalid

    def authenticate(self, request):
        if not settings.SUPABASE_URL:
            return None
        header = authentication.get_authorization_header(request).split()
        if len(header) != 2 or header[0].decode().lower() != self.keyword:
            return None
        token = header[1].decode()
        if not _looks_like_supabase(token):
            return None
        try:
            claims = verify_supabase_token(token)
        except ValueError as exc:
            raise exceptions.AuthenticationFailed("Invalid or expired session.") from exc
        meta, app = claims.get("user_metadata") or {}, claims.get("app_metadata") or {}
        provider = app.get("provider", "")
        flag = meta.get("email_verified")
        # Password sign-ups must PROVE the address (missing flag = not proven). Google/GitHub assert it themselves.
        verified = flag is True if provider == "email" else flag is not False
        if provider == "email" and not verified and settings.REQUIRE_VERIFIED_EMAIL:
            raise exceptions.AuthenticationFailed("Email address is not verified.")
        user, identity = self._user_for(claims, provider, verified, meta)
        aal = claims.get("aal", "aal1")
        if aal == "aal2" and not identity.mfa_required:
            identity.mfa_required = True
            identity.save(update_fields=["mfa_required"])
        if identity.mfa_required and aal != "aal2":
            raise exceptions.PermissionDenied("Multi-factor authentication required.", code="mfa_required")
        return user, claims  # request.auth = verified claims

    @transaction.atomic
    def _user_for(self, claims, provider, verified, meta):
        uid = claims["sub"]
        email = (claims.get("email") or "").lower()
        identity = ExternalIdentity.objects.select_related("user").filter(uid=uid).first()
        if identity is None:
            user = None
            # Link a pre-provisioned account (e.g. the bootstrap super admin) only for a verified email.
            if email and verified:
                user = User.objects.filter(email__iexact=email, external_identity__isnull=True).first()
            if user is None:
                base = (email.split("@")[0] if email else f"user-{uid[:8]}")[:30] or "user"
                username, n = base, 0
                while User.objects.filter(username=username).exists():
                    n += 1
                    username = f"{base[:26]}{n}"
                name = (meta.get("full_name") or meta.get("name") or "")[:150]
                user = User.objects.create_user(username=username, email=email, first_name=name)
                user.set_unusable_password(); user.save(update_fields=["password"])
            identity = ExternalIdentity.objects.create(user=user, uid=uid)
        # Email/password registration never proved the address, so someone else may have created this account first. Once
        # the real owner has proved it, any old password (and the sessions issued for it) must stop working. Checked on every
        # verified sign-in so accounts linked earlier are covered too. Operator-created staff accounts keep theirs.
        account = identity.user
        if verified and account.has_usable_password() and not (account.is_staff or account.is_superuser):
            account.set_unusable_password(); account.save(update_fields=["password"])
        identity.provider, identity.email_verified, identity.last_login_at = provider, verified, timezone.now()
        identity.save(update_fields=["provider", "email_verified", "last_login_at"])
        UserRole.objects.get_or_create(user=identity.user, defaults={"role": Role.STUDENT})
        if not identity.user.is_active:
            raise exceptions.AuthenticationFailed("Account disabled.")
        return identity.user, identity
