from django.conf import settings
from django.db import models


class Subject(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="subjects")
    name = models.CharField(max_length=160)
    code = models.CharField(max_length=40)
    description = models.TextField(blank=True)
    faculty = models.CharField(max_length=160, blank=True)
    progress = models.PositiveSmallIntegerField(default=0)
    current_topic = models.CharField(max_length=160, blank=True)
    next_action = models.CharField(max_length=240, blank=True)
    syllabus_total = models.PositiveIntegerField(default=0)
    syllabus_completed = models.PositiveIntegerField(default=0)

    class Meta:
        constraints = (models.UniqueConstraint(fields=("student", "code"), name="unique_student_subject_code"),)
        indexes = (models.Index(fields=("student", "name")),)


class AttendanceRecord(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="attendance_records")
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name="attendance_records")
    session_date = models.DateField()
    attended = models.BooleanField(default=False)

    class Meta:
        constraints = (models.UniqueConstraint(fields=("student", "subject", "session_date"), name="unique_attendance_session"),)
        indexes = (models.Index(fields=("student", "subject", "session_date")),)


class TimetableItem(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="timetable")
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name="timetable_items")
    day = models.CharField(max_length=12)
    start_time = models.TimeField()
    end_time = models.TimeField()
    room = models.CharField(max_length=80, blank=True)
    faculty = models.CharField(max_length=160, blank=True)


class AcademicProfile(models.Model):
    student = models.OneToOneField(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="academic_profile")
    semester = models.CharField(max_length=32, blank=True)
    cgpa = models.DecimalField(max_digits=4, decimal_places=2, default=0)
    attendance_target = models.PositiveSmallIntegerField(default=75)


class Result(models.Model):
    student = models.ForeignKey(settings.AUTH_USER_MODEL, on_delete=models.CASCADE, related_name="academic_results")
    subject = models.ForeignKey(Subject, on_delete=models.CASCADE, related_name="results")
    marks = models.DecimalField(max_digits=6, decimal_places=2)
    total_marks = models.DecimalField(max_digits=6, decimal_places=2)
    grade = models.CharField(max_length=10, blank=True)
    semester = models.CharField(max_length=32, blank=True)
