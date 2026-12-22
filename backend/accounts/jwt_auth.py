"""Studify's own email/password tokens. An account protected by a second factor cannot be entered with a password alone."""
from rest_framework import exceptions
from rest_framework_simplejwt.authentication import JWTAuthentication


def needs_second_factor(user) -> bool:
    identity = getattr(user, "external_identity", None)
    return bool(identity and identity.mfa_required)


class StudifyJWTAuthentication(JWTAuthentication):
    def get_user(self, validated_token):
        user = super().get_user(validated_token)
        if needs_second_factor(user):
            raise exceptions.PermissionDenied("Multi-factor authentication required.", code="mfa_required")
        return user
