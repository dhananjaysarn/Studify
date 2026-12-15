from django.contrib.auth import get_user_model
from django.core.management.base import BaseCommand, CommandError

from accounts.models import Role, UserRole


class Command(BaseCommand):
    help = ("Securely create the first Super Admin. No password is created or stored: the person signs in "
            "through Supabase (with MFA enrolled) using this verified email and is linked automatically.")

    def add_arguments(self, parser):
        parser.add_argument("--email", required=True)

    def handle(self, *args, **opts):
        User = get_user_model()
        email = opts["email"].strip().lower()
        if "@" not in email:
            raise CommandError("A valid email is required.")
        if UserRole.objects.filter(role=Role.SUPER_ADMIN).exists():
            raise CommandError("A Super Admin already exists. Use the admin API to assign roles.")
        user = User.objects.filter(email__iexact=email).first()
        if user is None:
            user = User(username=email.split("@")[0][:30], email=email)
            user.set_unusable_password(); user.save()
        UserRole.objects.update_or_create(user=user, defaults={"role": Role.SUPER_ADMIN})
        self.stdout.write(self.style.SUCCESS(f"{email} is now Super Admin. They must sign in once with a verified email."))
