from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):

    dependencies = [
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
        ("learning", "0001_initial"),
    ]

    operations = [
        migrations.CreateModel(
            name="PaperAttemptRecord",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("paper_id", models.CharField(max_length=120)),
                ("payload", models.JSONField(default=dict)),
                ("submitted_at", models.DateTimeField(auto_now_add=True)),
                ("student", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="paper_attempt_records", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ("-submitted_at",), "indexes": [models.Index(fields=["student", "paper_id"], name="learning_pa_student_3f9343_idx")]},
        ),
        migrations.CreateModel(
            name="SavedPaper",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("paper_id", models.CharField(max_length=120)),
                ("saved_at", models.DateTimeField(auto_now_add=True)),
                ("student", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="saved_papers", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ("-saved_at",)},
        ),
        migrations.CreateModel(
            name="PracticalSubmissionRecord",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("practical_id", models.CharField(max_length=120)),
                ("code", models.TextField(blank=True)),
                ("output", models.TextField(blank=True)),
                ("status", models.CharField(choices=[("not_started", "Not started"), ("draft", "Draft"), ("passed", "Passed"), ("failed", "Failed")], default="not_started", max_length=20)),
                ("last_tested_at", models.DateTimeField(blank=True, null=True)),
                ("notes", models.TextField(blank=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("student", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="practical_submissions", to=settings.AUTH_USER_MODEL)),
            ],
            options={"ordering": ("-updated_at",)},
        ),
        migrations.AddConstraint(
            model_name="savedpaper",
            constraint=models.UniqueConstraint(fields=("student", "paper_id"), name="unique_saved_paper"),
        ),
        migrations.AddConstraint(
            model_name="practicalsubmissionrecord",
            constraint=models.UniqueConstraint(fields=("student", "practical_id"), name="unique_practical_submission"),
        ),
    ]
