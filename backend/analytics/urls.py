from django.urls import path

from .views import DashboardAnalyticsView, EmptyAnalyticsView

urlpatterns = [
    path("analytics/dashboard/", DashboardAnalyticsView.as_view()),
    path("analytics/academic/", EmptyAnalyticsView.as_view()),
    path("analytics/learning/", EmptyAnalyticsView.as_view()),
    path("analytics/productivity/", DashboardAnalyticsView.as_view()),
    path("analytics/career/", EmptyAnalyticsView.as_view()),
]
