from django.contrib.auth import get_user_model
from rest_framework import serializers, status
from rest_framework.response import Response
from rest_framework.views import APIView

from .models import AuditLog, Role, UserRole
from .permissions import ASSIGNABLE, HasRole, get_role

User = get_user_model()
STAFF = HasRole.of(Role.SUPER_ADMIN, Role.ADMIN)


def client_ip(request):
    from .netutil import client_ip as trusted_ip
    return trusted_ip(request) or None


def audit(request, action, target=None, **metadata):
    AuditLog.objects.create(actor=request.user, action=action, target_user=target, metadata=metadata, ip_address=client_ip(request))
    from config.ops import security_event

    security_event(action, request, target=getattr(target, "id", None))


class AdminUserListView(APIView):
    permission_classes = (STAFF,)

    def get(self, request):
        q = request.query_params.get("q", "").strip()
        users = User.objects.all().order_by("id")
        if q:
            users = users.filter(email__icontains=q) | users.filter(username__icontains=q)
        users = users[:100]
        return Response({"success": True, "data": [
            {"id": u.id, "email": u.email, "name": u.get_full_name() or u.username, "role": get_role(u), "is_active": u.is_active} for u in users]})


class RoleSerializer(serializers.Serializer):
    role = serializers.ChoiceField(choices=Role.choices)


class AdminUserRoleView(APIView):
    permission_classes = (STAFF,)

    def patch(self, request, user_id):
        s = RoleSerializer(data=request.data); s.is_valid(raise_exception=True)
        new_role = s.validated_data["role"]
        target = User.objects.filter(id=user_id).first()
        if target is None:
            return Response({"success": False, "message": "User not found."}, status=status.HTTP_404_NOT_FOUND)
        actor_role = get_role(request.user)
        current = get_role(target)
        # Admins may not touch peers/superiors and may not grant admin-level roles; only super admins can.
        if new_role not in ASSIGNABLE.get(actor_role, set()) or current in (Role.SUPER_ADMIN, Role.ADMIN) and actor_role != Role.SUPER_ADMIN:
            audit(request, "role_change_denied", target, attempted=new_role)
            return Response({"success": False, "message": "You are not allowed to assign this role."}, status=status.HTTP_403_FORBIDDEN)
        if target.id == request.user.id and new_role != current:
            return Response({"success": False, "message": "You cannot change your own role."}, status=status.HTTP_403_FORBIDDEN)
        UserRole.objects.update_or_create(user=target, defaults={"role": new_role})
        audit(request, "role_changed", target, old=current, new=new_role)
        return Response({"success": True, "data": {"id": target.id, "role": new_role}, "message": "Role updated"})


class AdminAuditLogView(APIView):
    permission_classes = (STAFF,)

    def get(self, request):
        logs = AuditLog.objects.select_related("actor", "target_user")[:200]
        return Response({"success": True, "data": [
            {"id": l.id, "action": l.action, "actor": l.actor.email if l.actor else None,
             "target": l.target_user.email if l.target_user else None, "metadata": l.metadata, "at": l.created_at} for l in logs]})


class SecurityStatusView(APIView):
    """What the signed-in user's security posture is. Safe for any authenticated user."""

    def get(self, request):
        ident = getattr(request.user, "external_identity", None)
        claims = request.auth if isinstance(request.auth, dict) else {}
        role = get_role(request.user)
        return Response({"success": True, "data": {
            "role": role, "aal": claims.get("aal", "legacy"), "provider": ident.provider if ident else "legacy-password",
            "mfa_required": bool(ident and ident.mfa_required), "privileged_needs_mfa": role in ("moderator", "admin", "super_admin")}})


class MfaOffView(APIView):
    """Stops requiring a second factor. Only allowed in a session that just passed one, so a stolen password can't do it."""

    def post(self, request):
        ident = getattr(request.user, "external_identity", None)
        if not (isinstance(request.auth, dict) and request.auth.get("aal") == "aal2") or ident is None:
            return Response({"success": False, "message": "Verify with your authenticator app first."}, status=status.HTTP_403_FORBIDDEN)
        if get_role(request.user) in ("moderator", "admin", "super_admin"):
            return Response({"success": False, "message": "Staff accounts must keep multi-factor authentication on."}, status=status.HTTP_403_FORBIDDEN)
        ident.mfa_required = False; ident.save(update_fields=["mfa_required"])
        audit(request, "mfa_requirement_removed", request.user)
        return Response({"success": True, "message": "Multi-factor requirement removed."})
