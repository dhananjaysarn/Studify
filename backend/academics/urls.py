from rest_framework.routers import DefaultRouter
from .views import AttendanceViewSet, ResultViewSet, SubjectViewSet, TimetableViewSet

router = DefaultRouter()
router.register("academics/subjects", SubjectViewSet, basename="subject")
router.register("academics/attendance", AttendanceViewSet, basename="attendance")
router.register("academics/results", ResultViewSet, basename="result")
router.register("academics/timetable", TimetableViewSet, basename="timetable")
urlpatterns = router.urls
