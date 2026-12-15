from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    dependencies = [
        ("career", "0001_initial"),
        migrations.swappable_dependency(settings.AUTH_USER_MODEL),
    ]

    operations = [
        migrations.CreateModel(
            name="InterviewAttempt",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("question_id", models.CharField(max_length=80)),
                ("category", models.CharField(max_length=40)),
                ("difficulty", models.CharField(max_length=20)),
                ("answer", models.TextField()),
                ("score", models.PositiveSmallIntegerField()),
                ("feedback", models.TextField()),
                ("submitted_at", models.DateTimeField(auto_now_add=True)),
                ("student", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="interview_attempts", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "ordering": ("-submitted_at",),
                "indexes": [models.Index(fields=["student", "category"], name="career_inte_student_38357a_idx")],
            },
        ),
    ]
