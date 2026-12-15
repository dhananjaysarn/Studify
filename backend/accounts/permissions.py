from rest_framework import permissions

from .models import Role, UserRole

# Which roles each role may assign. Nobody can grant a role at or above their own, except super admins.
ASSIGNABLE = {
    Role.SUPER_ADMIN: {r.value for r in Role},
    Role.ADMIN: {Role.MODERATOR, Role.STUDENT, Role.MENTOR},
}


# Roles that can change other people's data. They must always have passed a second factor (aal2).
PRIVILEGED = {Role.SUPER_ADMIN, Role.ADMIN, Role.MODERATOR}


def has_mfa(request) -> bool:
    """True only for a Supabase token that passed a second factor. Legacy JWT never counts."""
    from django.conf import settings
    if not getattr(settings, "ENFORCE_PRIVILEGED_MFA", True):
        return True
    return isinstance(request.auth, dict) and request.auth.get("aal") == "aal2"


def get_role(user) -> str:
    if not user or not user.is_authenticated:
        return ""
    assignment = UserRole.objects.filter(user=user).first()
    return assignment.role if assignment else Role.STUDENT


class HasRole(permissions.BasePermission):
    """Server-side role check. Use via `permission_classes = (HasRole.of("admin", "super_admin"),)`."""

    allowed: tuple = ()

    @classmethod
    def of(cls, *roles):
        return type("HasRole_" + "_".join(roles), (cls,), {"allowed": tuple(roles)})

    message = "Insufficient role."

    def has_permission(self, request, view):
        if not (request.user and request.user.is_authenticated):
            return False
        role = get_role(request.user)
        if role not in self.allowed:
            self.message = "Insufficient role."
            return False
        if role in PRIVILEGED and not has_mfa(request):
            self.message = "Multi-factor authentication required for this action."
            return False
        return True
