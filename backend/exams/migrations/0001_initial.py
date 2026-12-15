from django.conf import settings
from django.db import migrations, models
import django.db.models.deletion


class Migration(migrations.Migration):
    initial = True

    dependencies = [migrations.swappable_dependency(settings.AUTH_USER_MODEL)]

    operations = [
        migrations.CreateModel(
            name="Exam",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("subject", models.CharField(max_length=160)),
                ("subject_id", models.CharField(blank=True, max_length=80)),
                ("date", models.DateField(blank=True, null=True)),
                ("time", models.TimeField(blank=True, null=True)),
                ("exam_type", models.CharField(blank=True, max_length=80)),
                ("progress", models.PositiveSmallIntegerField(default=0)),
                ("syllabus", models.JSONField(blank=True, default=list)),
                ("created_at", models.DateTimeField(auto_now_add=True)),
                ("updated_at", models.DateTimeField(auto_now=True)),
                ("student", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="exams", to=settings.AUTH_USER_MODEL)),
            ],
            options={
                "ordering": ("date", "time", "-created_at"),
                "indexes": [models.Index(fields=["student", "date"], name="exams_exam_student_362f1c_idx")],
            },
        ),
        migrations.CreateModel(
            name="ExamAttempt",
            fields=[
                ("id", models.BigAutoField(auto_created=True, primary_key=True, serialize=False, verbose_name="ID")),
                ("score", models.DecimalField(decimal_places=2, max_digits=6)),
                ("total", models.DecimalField(decimal_places=2, max_digits=6)),
                ("submitted_at", models.DateTimeField(auto_now_add=True)),
                ("answers", models.JSONField(blank=True, default=dict)),
                ("exam", models.ForeignKey(on_delete=django.db.models.deletion.CASCADE, related_name="attempts", to="exams.exam")),
            ],
            options={"ordering": ("-submitted_at",)},
        ),
    ]
