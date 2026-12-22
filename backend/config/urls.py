"""
URL configuration for config project.

The `urlpatterns` list routes URLs to views. For more information please see:
    https://docs.djangoproject.com/en/6.1/topics/http/urls/
Examples:
Function views
    1. Add an import:  from my_app import views
    2. Add a URL to urlpatterns:  path('', views.home, name='home')
Class-based views
    1. Add an import:  from other_app.views import Home
    2. Add a URL to urlpatterns:  path('', Home.as_view(), name='home')
Including another URLconf
    1. Import the include() function: from django.urls import include, path
    2. Add a URL to urlpatterns:  path('blog/', include('blog.urls'))
"""
from django.contrib import admin
from django.urls import include, path
from accounts.views import DeleteAccountView, HealthView, ReadyView
from connect.views import ReviewViewSet
from accounts.admin_views import AdminAuditLogView, AdminUserListView, AdminUserRoleView, MfaOffView, SecurityStatusView
from accounts.views import ContactView, ProfileView, V1HealthView
from rest_framework_simplejwt.views import TokenRefreshView

urlpatterns = [
    path('admin/', admin.site.urls),
    path('health/', HealthView.as_view(), name='health'),
    path('health/ready/', ReadyView.as_view(), name='health_ready'),
    path('auth/', include('accounts.urls')),
    path('auth/refresh/', TokenRefreshView.as_view(), name='token_refresh'),
    path('api/auth/', include('accounts.urls')),
    path('api/auth/refresh/', TokenRefreshView.as_view(), name='api_token_refresh'),
    path('api/v1/health/', V1HealthView.as_view(), name='api_v1_health'),
    path('api/v1/auth/', include('accounts.urls')),
    path('api/v1/auth/refresh/', TokenRefreshView.as_view(), name='api_v1_token_refresh'),
    path('api/v1/profile/', ProfileView.as_view(), name='api_v1_profile'),
    path('api/v1/auth/delete-account/', DeleteAccountView.as_view(), name='auth_delete_account'),
    path('api/v1/contact/', ContactView.as_view(), name='api_v1_contact'),
    path('api/v1/auth/security/', SecurityStatusView.as_view(), name='auth_security'),
    path('api/v1/auth/security/mfa-off/', MfaOffView.as_view(), name='auth_mfa_off'),
    path('api/v1/admin/users/', AdminUserListView.as_view(), name='admin_users'),
    path('api/v1/admin/users/<int:user_id>/role/', AdminUserRoleView.as_view(), name='admin_user_role'),
    path('api/v1/admin/audit-logs/', AdminAuditLogView.as_view(), name='admin_audit_logs'),
    path('api/v1/', include('assignments.urls')),
    path('api/v1/', include('learning.urls')),
    path('api/v1/', include('productivity.urls')),
    path('api/v1/', include('opportunities.urls')),
    path('api/v1/', include('academics.urls')),
    path('api/v1/', include('notifications.urls')),
    path('api/v1/', include('career.urls')),
    path('api/v1/', include('teamwork.urls')),
    path('api/v1/ai/', include('ai.urls')),
    path('api/v1/', include('documents.urls')),
    path('api/v1/', include('analytics.urls')),
    path('api/v1/', include('exams.urls')),
    path('api/v1/life/', include('life.urls')),
    path('api/v1/connect/', include('connect.urls')),
    path('api/v1/reviews/', ReviewViewSet.as_view({'get': 'list', 'post': 'create'}), name='reviews'),
    path('api/v1/toolkit/', include('toolkit.urls')),
    path('api/v1/', include('storage.urls')),
    path('api/v1/library/', include('library.urls')),
]
