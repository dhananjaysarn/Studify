import secrets

from django.conf import settings
from django.db import models


def generate_personal_id():
    alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
    while True:
        personal_id = f"STU-{''.join(secrets.choice(alphabet) for _ in range(10))}"
        if not UserProfile.objects.filter(personal_id=personal_id).exists():
            return personal_id


class UserProfile(models.Model):
    """Student-specific data kept separate from Django's authentication user."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="profile")
    personal_id = models.CharField(max_length=14, unique=True, default=generate_personal_id)
    phone = models.CharField(max_length=32, blank=True)
    location = models.CharField(max_length=120, blank=True)
    college = models.CharField(max_length=200, blank=True)
    course = models.CharField(max_length=200, blank=True)
    semester = models.CharField(max_length=32, blank=True)
    target_role = models.CharField(max_length=160, blank=True)
    about = models.TextField(blank=True)
    avatar = models.URLField(blank=True)
    updated_at = models.DateTimeField(auto_now=True)

    def __str__(self):
        return f"{self.user.get_full_name() or self.user.username}'s profile"


class Role(models.TextChoices):
    SUPER_ADMIN = "super_admin", "Super Admin"
    ADMIN = "admin", "Admin"
    MODERATOR = "moderator", "Moderator"
    STUDENT = "student", "Student / Learner"
    MENTOR = "mentor", "Mentor"


class UserRole(models.Model):
    """One role per user. Changed only through the admin API (audited), never by the user."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="role_assignment")
    role = models.CharField(max_length=20, choices=Role.choices, default=Role.STUDENT, db_index=True)
    updated_at = models.DateTimeField(auto_now=True)


class ExternalIdentity(models.Model):
    """Links an identity-provider subject (Supabase user id) to a Django user. The subject is the trusted key."""

    user = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="external_identity")
    uid = models.CharField(max_length=128, unique=True)
    provider = models.CharField(max_length=40, blank=True)
    email_verified = models.BooleanField(default=False)
    last_login_at = models.DateTimeField(null=True, blank=True)
    # Becomes True the first time this user passes a second factor. From then on a password-only (aal1) token is refused.
    mfa_required = models.BooleanField(default=False)


class AuditLog(models.Model):
    actor = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, on_delete=models.SET_NULL, related_name="audit_actions")
    action = models.CharField(max_length=60, db_index=True)
    target_user = models.ForeignKey(settings.AUTH_USER_MODEL, null=True, blank=True, on_delete=models.SET_NULL, related_name="audit_targets")
    metadata = models.JSONField(default=dict, blank=True)
    ip_address = models.GenericIPAddressField(null=True, blank=True)
    created_at = models.DateTimeField(auto_now_add=True, db_index=True)

    class Meta:
        ordering = ("-created_at",)


class ContactMessage(models.Model):
    """A message sent from the public Contact page. Read it in the Django admin."""

    name = models.CharField(max_length=120)
    email = models.EmailField()
    subject = models.CharField(max_length=160, blank=True)
    message = models.TextField(max_length=3000)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)

    def __str__(self):
        return f"{self.name} <{self.email}>"
