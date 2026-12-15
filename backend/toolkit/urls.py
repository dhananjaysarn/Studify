from rest_framework.routers import DefaultRouter

from django.urls import path

from .views import AttendanceViewSet, LearnerProfileView

router = DefaultRouter()
router.register("attendance", AttendanceViewSet, basename="attendance")
urlpatterns = router.urls + [path("profile/", LearnerProfileView.as_view(), name="learner-profile")]
