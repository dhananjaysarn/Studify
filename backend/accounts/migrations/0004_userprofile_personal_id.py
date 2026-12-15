import secrets

import accounts.models
from django.conf import settings
from django.db import migrations, models


ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"


def populate_personal_ids(apps, schema_editor):
    User = apps.get_model(*settings.AUTH_USER_MODEL.split("."))
    UserProfile = apps.get_model("accounts", "UserProfile")
    used = set(UserProfile.objects.exclude(personal_id__isnull=True).values_list("personal_id", flat=True))

    def new_id():
        while True:
            candidate = f"STU-{''.join(secrets.choice(ALPHABET) for _ in range(10))}"
            if candidate not in used:
                used.add(candidate)
                return candidate

    for user_id in User.objects.values_list("id", flat=True).iterator():
        profile, _ = UserProfile.objects.get_or_create(user_id=user_id)
        if not profile.personal_id:
            profile.personal_id = new_id()
            profile.save(update_fields=("personal_id",))


class Migration(migrations.Migration):

    dependencies = [
        ("accounts", "0003_externalidentity_delete_firebaseidentity"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.AddField(
            model_name="userprofile",
            name="personal_id",
            field=models.CharField(blank=True, max_length=14, null=True, unique=True),
        ),
        migrations.RunPython(populate_personal_ids, migrations.RunPython.noop),
        migrations.AlterField(
            model_name="userprofile",
            name="personal_id",
            field=models.CharField(default=accounts.models.generate_personal_id, max_length=14, unique=True),
        ),
    ]
