from django.urls import path

from .views import ChatView, ConversationDetailView, ConversationListView, ToolView, PhotoDoubtView, StatusView, UsageView

urlpatterns = [
    path("chat/", ChatView.as_view(), name="ai-chat"),
    path("usage/", UsageView.as_view(), name="ai-usage"),
    path("status/", StatusView.as_view(), name="ai-status"),
    path("tools/", ToolView.as_view(), name="ai-tools"),
    path("photo-doubt/", PhotoDoubtView.as_view(), name="ai-photo-doubt"),
    path("conversations/", ConversationListView.as_view(), name="ai-conversations"),
    path("conversations/<int:conversation_id>/", ConversationDetailView.as_view(), name="ai-conversation-detail"),
]
