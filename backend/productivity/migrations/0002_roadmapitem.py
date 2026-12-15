from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [("productivity", "0001_initial"), migrations.swappable_dependency(settings.AUTH_USER_MODEL)]

    operations = [
        migrations.CreateModel(
            name="RoadmapItem",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("title", models.CharField(max_length=200)),
                ("stage", models.PositiveSmallIntegerField(default=1)),
                ("status", models.CharField(choices=[("Planned", "Planned"), ("Current", "Current"), ("Completed", "Completed")], default="Planned", max_length=20)),
                ("dependencies", models.JSONField(blank=True, default=list)),
                ("resources", models.JSONField(blank=True, default=list)),
                ("target_date", models.DateField(blank=True, null=True)),
                ("student", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="roadmap_items", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ("stage", "id"), "constraints": [models.UniqueConstraint(fields=("student", "title"), name="unique_student_roadmap_title")]},
        ),
    ]
