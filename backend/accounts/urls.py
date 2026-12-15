from django.urls import path

from .views import HealthView, LoginView, MeView, ProfileView, RegisterView, V1HealthView

urlpatterns = [
    path("health/", HealthView.as_view(), name="health"),
    path("register/", RegisterView.as_view(), name="register"),
    path("login/", LoginView.as_view(), name="login"),
    path("me/", MeView.as_view(), name="me"),
    path("v1-health/", V1HealthView.as_view(), name="v1-health"),
    path("profile/", ProfileView.as_view(), name="profile"),
]
