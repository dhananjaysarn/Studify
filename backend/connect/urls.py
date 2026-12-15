from django.urls import path
from rest_framework.routers import DefaultRouter

from .views import (ChatFileView, ChatView, CommentViewSet, CommunityViewSet, DirectView, EventRsvpView, EventsView, InviteView, JoinCodeView, MemberRoleView, MessageReportQueueView, MessageReportView, MembersView, MessageView,
                    MuteView, PhotoView, PinView, PollView, PollVoteView, PostViewSet, ReactView, ReportQueueView, ReportView, ResourceViewSet, ReviewViewSet, PushKeyView, PushSubscribeView, TypingView)

router = DefaultRouter()
router.register("communities", CommunityViewSet, basename="community")
router.register("posts", PostViewSet, basename="post")
router.register("comments", CommentViewSet, basename="comment")
router.register("reviews", ReviewViewSet, basename="review")
router.register("resources", ResourceViewSet, basename="resource")
urlpatterns = [
    path("communities/dm/", DirectView.as_view(), name="dm"),
    path("communities/join-code/", JoinCodeView.as_view(), name="join-code"),
    path("communities/<int:pk>/messages/", ChatView.as_view(), name="chat"),
    path("communities/<int:pk>/messages/<str:msg_id>/", MessageView.as_view(), name="message"),
    path("communities/<int:pk>/messages/<str:msg_id>/react/", ReactView.as_view(), name="react"),
    path("communities/<int:pk>/messages/<str:msg_id>/report/", MessageReportView.as_view(), name="message-report"),
    path("communities/<int:pk>/members/role/", MemberRoleView.as_view(), name="member-role"),
    path("communities/<int:pk>/mute/", MuteView.as_view(), name="mute"),
    path("communities/<int:pk>/photo/", PhotoView.as_view(), name="photo"),
    path("push/key/", PushKeyView.as_view(), name="push-key"),
    path("push/subscription/", PushSubscribeView.as_view(), name="push-subscribe"),
    path("communities/<int:pk>/invite/", InviteView.as_view(), name="invite"),
    path("message-reports/", MessageReportQueueView.as_view(), name="message-report-queue"),
    path("communities/<int:pk>/pin/", PinView.as_view(), name="pin"),
    path("communities/<int:pk>/polls/", PollView.as_view(), name="poll"),
    path("communities/<int:pk>/polls/<str:msg_id>/vote/", PollVoteView.as_view(), name="poll-vote"),
    path("communities/<int:pk>/typing/", TypingView.as_view(), name="typing"),
    path("communities/<int:pk>/events/", EventsView.as_view(), name="events"),
    path("communities/<int:pk>/events/<int:event_id>/rsvp/", EventRsvpView.as_view(), name="event-rsvp"),
    path("communities/<int:pk>/files/<str:doc_id>/", ChatFileView.as_view(), name="chat-file"),
    path("communities/<int:pk>/members/", MembersView.as_view(), name="members"),
] + router.urls + [
    path("reports/", ReportView.as_view(), name="report"),
    path("reports/queue/", ReportQueueView.as_view(), name="report-queue"),
]
