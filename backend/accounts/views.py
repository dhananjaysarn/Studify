from django.contrib.auth import get_user_model
from rest_framework import permissions, status
from rest_framework.exceptions import ValidationError
from rest_framework.response import Response
from rest_framework.views import APIView
from rest_framework_simplejwt.tokens import RefreshToken

from .models import UserProfile
from .netutil import client_ip
from .serializers import LoginSerializer, ProfileSerializer, RegisterSerializer, UserSerializer

User = get_user_model()


def token_response(user):
    refresh = RefreshToken.for_user(user)
    return {
        "access": str(refresh.access_token),
        "refresh": str(refresh),
        "user": UserSerializer(user).data,
    }


class HealthView(APIView):
    permission_classes = (permissions.AllowAny,)

    def get(self, request):
        return Response({"status": "ok"})


class ReadyView(APIView):
    """Deep check for uptime monitors: 200 when the database works (status ok or degraded), 503 when it does not. Names components only, no details."""

    permission_classes = (permissions.AllowAny,)
    throttle_scope = "anon"

    def get(self, request):
        from config.ops import readiness

        data = readiness()
        return Response(data, status=503 if data["status"] == "down" else 200)


class V1HealthView(APIView):
    permission_classes = (permissions.AllowAny,)

    def get(self, request):
        return Response({
            "success": True,
            "data": {"status": "healthy"},
            "message": "Studify API is healthy",
        })


LOGIN_MAX_FAILS = 5        # wrong passwords per email + IP before a pause
LOGIN_MAX_FAILS_IP = 40    # wrong passwords from one IP (any email) before a pause
LOGIN_LOCK_SECONDS = 15 * 60


def _count_failure(*keys):
    from django.core.cache import cache

    for key in keys:
        cache.add(key, 0, LOGIN_LOCK_SECONDS)
        cache.incr(key)


class RegisterView(APIView):
    permission_classes = (permissions.AllowAny,)
    throttle_scope = "register"

    def post(self, request):
        serializer = RegisterSerializer(data=request.data)
        serializer.is_valid(raise_exception=True)
        return Response(token_response(serializer.save()), status=status.HTTP_201_CREATED)


class LoginView(APIView):
    """Email + password. After 5 wrong passwords for the same email from the same IP (or 40 from one IP) sign-in
    pauses for 15 minutes. Blocking per email+IP means a stranger cannot lock the real owner out of their account."""

    permission_classes = (permissions.AllowAny,)
    throttle_scope = "login"

    def post(self, request):
        from django.core.cache import cache

        email = str(request.data.get("email", "")).lower().strip()[:254]
        ip = client_ip(request)
        pair_key, ip_key = f"login-fail:{ip}:{email}", f"login-fail-ip:{ip}"
        if cache.get(pair_key, 0) >= LOGIN_MAX_FAILS or cache.get(ip_key, 0) >= LOGIN_MAX_FAILS_IP:
            from config.ops import security_event

            security_event("login_locked", request)
            response = Response({"detail": "Too many failed sign-in attempts. Please wait 15 minutes, or use 'Forgot password'."}, status=status.HTTP_429_TOO_MANY_REQUESTS)
            response["Retry-After"] = str(LOGIN_LOCK_SECONDS)
            return response
        serializer = LoginSerializer(data=request.data)
        if not serializer.is_valid():
            _count_failure(pair_key, ip_key)
            from config.ops import security_event

            security_event("login_failed", request)
            raise ValidationError(serializer.errors)
        cache.delete(pair_key)
        return Response(token_response(serializer.validated_data["user"]))


class MeView(APIView):
    def get(self, request):
        return Response(UserSerializer(request.user).data)


class ProfileView(APIView):
    def get(self, request):
        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        return Response({"success": True, "data": ProfileSerializer(profile).data, "message": "Profile retrieved"})

    def patch(self, request):
        profile, _ = UserProfile.objects.get_or_create(user=request.user)
        serializer = ProfileSerializer(profile, data=request.data, partial=True)
        serializer.is_valid(raise_exception=True)
        serializer.save()
        return Response({"success": True, "data": serializer.data, "message": "Profile updated"})


class ContactView(APIView):
    """Public Contact form: POST {name, email, subject, message}. Limited to 5 messages per hour per IP."""

    permission_classes = (permissions.AllowAny,)
    authentication_classes = ()

    def post(self, request):
        from django.core.cache import cache
        from django.core.exceptions import ValidationError
        from django.core.validators import validate_email

        from .models import ContactMessage

        ip = client_ip(request)
        key = f"contact-rate:{ip}"
        count = cache.get(key, 0)
        if count >= 5:
            return Response({"detail": "Too many messages. Please try again later."}, status=status.HTTP_429_TOO_MANY_REQUESTS)
        data = request.data
        name = str(data.get("name", "")).strip()[:120]
        email = str(data.get("email", "")).strip()[:254]
        subject = str(data.get("subject", "")).strip()[:160]
        message = str(data.get("message", "")).strip()[:3000]
        errors = {}
        if not name:
            errors["name"] = "Enter your name."
        try:
            validate_email(email)
        except ValidationError:
            errors["email"] = "Enter a valid email address."
        if len(message) < 10:
            errors["message"] = "Message must be at least 10 characters."
        if errors:
            return Response(errors, status=status.HTTP_400_BAD_REQUEST)
        ContactMessage.objects.create(name=name, email=email, subject=subject, message=message)
        cache.set(key, count + 1, 3600)
        return Response({"message": "Thanks! We received your message."}, status=status.HTTP_201_CREATED)


class DeleteAccountView(APIView):
    """A student permanently deletes their own account. GET says what confirmation is needed."""

    throttle_scope = "login"  # a password is checked here, so guesses are limited like sign-in

    def get(self, request):
        return Response({"needs_password": request.user.has_usable_password()})

    def post(self, request):
        from career.models import Project

        def refuse(message, code=400):
            return Response({"message": message}, status=code)

        user = request.user
        if user.is_staff or user.is_superuser:
            return refuse("Staff accounts can only be removed by another administrator.", 403)
        if request.data.get("confirm") != "DELETE":
            return refuse("Type DELETE to confirm.")
        if user.has_usable_password():
            if not user.check_password(str(request.data.get("password", ""))):
                return refuse("That password is not correct.")
        elif str(request.data.get("email", "")).strip().lower() != user.email.lower():
            return refuse("Type your account email address to confirm.")
        shared = list(Project.objects.filter(student=user, members__isnull=False).distinct().values_list("name", flat=True)[:5])
        if shared:
            return refuse(f"Teammates still use these projects: {', '.join(shared)}. Remove the members or delete the projects first.", 409)
        user.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
