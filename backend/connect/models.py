from django.conf import settings
from django.db import models

U = settings.AUTH_USER_MODEL


class Community(models.Model):
    class Kind(models.TextChoices):
        GROUP = "group", "Group"
        DM = "dm", "Direct message"

    kind = models.CharField(max_length=5, choices=Kind.choices, default=Kind.GROUP, db_index=True)
    emoji = models.CharField(max_length=8, blank=True)
    invite_code = models.CharField(max_length=16, blank=True, db_index=True)
    pinned = models.JSONField(default=dict, blank=True)  # {"id","text","by"} snapshot of the pinned chat message
    photo_path = models.CharField(max_length=200, blank=True)  # group picture in private storage
    photo_v = models.PositiveIntegerField(default=0)  # bumps on every change so browsers refresh the picture
    name = models.CharField(max_length=80, unique=True)
    description = models.CharField(max_length=500, blank=True)
    category = models.CharField(max_length=40, default="General")
    created_by = models.ForeignKey(U, null=True, on_delete=models.SET_NULL, related_name="communities_created")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        verbose_name_plural = "communities"
        ordering = ("name",)


class Membership(models.Model):
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name="memberships")
    user = models.ForeignKey(U, on_delete=models.CASCADE, related_name="memberships")
    joined_at = models.DateTimeField(auto_now_add=True)
    is_mod = models.BooleanField(default=False)  # co-moderator chosen by the group owner
    muted = models.BooleanField(default=False)  # no push alerts from this chat

    class Meta:
        constraints = [models.UniqueConstraint(fields=["community", "user"], name="one_membership")]


class Post(models.Model):
    class Kind(models.TextChoices):
        POST = "post", "Post"
        QUESTION = "question", "Question"

    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name="posts")
    author = models.ForeignKey(U, on_delete=models.CASCADE, related_name="posts")
    kind = models.CharField(max_length=10, choices=Kind.choices, default=Kind.POST)
    title = models.CharField(max_length=160)
    body = models.TextField(max_length=5000)
    solved = models.BooleanField(default=False)
    is_hidden = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        indexes = [models.Index(fields=["community", "is_hidden", "-created_at"])]


class Comment(models.Model):
    post = models.ForeignKey(Post, on_delete=models.CASCADE, related_name="comments")
    author = models.ForeignKey(U, on_delete=models.CASCADE, related_name="comments")
    body = models.TextField(max_length=2000)
    is_hidden = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("created_at",)


class Resource(models.Model):
    """Free study-material exchange. Links only: Studify never hosts or redistributes copyrighted files."""

    class Status(models.TextChoices):
        PENDING = "pending", "Pending review"
        APPROVED = "approved", "Approved"
        REJECTED = "rejected", "Rejected"

    owner = models.ForeignKey(U, on_delete=models.CASCADE, related_name="resources")
    title = models.CharField(max_length=160)
    subject = models.CharField(max_length=80, blank=True)
    description = models.CharField(max_length=500, blank=True)
    url = models.URLField(max_length=500)
    source = models.CharField(max_length=200, help_text="Where the material comes from / who made it")
    i_own_or_may_share = models.BooleanField(default=False)
    status = models.CharField(max_length=10, choices=Status.choices, default=Status.PENDING, db_index=True)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)


class Report(models.Model):
    class Reason(models.TextChoices):
        SPAM = "spam", "Spam"
        ABUSE = "abuse", "Abuse or harassment"
        COPYRIGHT = "copyright", "Copyright"
        OTHER = "other", "Other"

    class Target(models.TextChoices):
        POST = "post", "Post"
        COMMENT = "comment", "Comment"
        RESOURCE = "resource", "Resource"

    reporter = models.ForeignKey(U, on_delete=models.CASCADE, related_name="reports_made")
    target_type = models.CharField(max_length=10, choices=Target.choices)
    target_id = models.PositiveIntegerField()
    reason = models.CharField(max_length=12, choices=Reason.choices)
    details = models.CharField(max_length=500, blank=True)
    status = models.CharField(max_length=10, default="open", db_index=True)
    resolved_by = models.ForeignKey(U, null=True, blank=True, on_delete=models.SET_NULL, related_name="reports_resolved")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        constraints = [models.UniqueConstraint(fields=["reporter", "target_type", "target_id"], name="one_report_per_user_target")]


class Review(models.Model):
    """A student's review of Studify. One per account; shown publicly, hideable by moderators."""

    owner = models.OneToOneField(U, on_delete=models.CASCADE, related_name="review")
    rating = models.PositiveSmallIntegerField()
    course = models.CharField(max_length=120, blank=True)
    comment = models.TextField(max_length=1000)
    is_hidden = models.BooleanField(default=False)
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)


class Reaction(models.Model):
    """An emoji reaction on one chat message (messages live in the document store, so we keep the id as text)."""

    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name="reactions")
    message_id = models.CharField(max_length=40, db_index=True)
    user = models.ForeignKey(U, on_delete=models.CASCADE, related_name="reactions")
    emoji = models.CharField(max_length=8)

    class Meta:
        constraints = [models.UniqueConstraint(fields=["message_id", "user", "emoji"], name="one_reaction_per_emoji")]


class ChatRead(models.Model):
    """When this member last opened a chat. Everything newer counts as unread."""

    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name="reads")
    user = models.ForeignKey(U, on_delete=models.CASCADE, related_name="chat_reads")
    read_at = models.DateTimeField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=["community", "user"], name="one_read_marker")]


class Presence(models.Model):
    """Last time the student was active in Connect. Online = seen in the last 2 minutes."""

    user = models.OneToOneField(U, on_delete=models.CASCADE, related_name="presence")
    seen_at = models.DateTimeField()


class PollVote(models.Model):
    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name="poll_votes")
    message_id = models.CharField(max_length=40, db_index=True)
    user = models.ForeignKey(U, on_delete=models.CASCADE, related_name="poll_votes")
    option = models.PositiveSmallIntegerField()

    class Meta:
        constraints = [models.UniqueConstraint(fields=["message_id", "user"], name="one_vote_per_poll")]


class StudyEvent(models.Model):
    """A scheduled study session, exam revision or deadline for a group."""

    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name="events")
    title = models.CharField(max_length=120)
    starts_at = models.DateTimeField()
    link = models.URLField(max_length=300, blank=True)
    created_by = models.ForeignKey(U, null=True, on_delete=models.SET_NULL, related_name="events_created")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("starts_at",)


class EventRSVP(models.Model):
    event = models.ForeignKey(StudyEvent, on_delete=models.CASCADE, related_name="rsvps")
    user = models.ForeignKey(U, on_delete=models.CASCADE, related_name="event_rsvps")

    class Meta:
        constraints = [models.UniqueConstraint(fields=["event", "user"], name="one_rsvp")]


class MessageReport(models.Model):
    """A chat message reported by a member. The text is copied here so moderators can still review it after it is deleted."""

    community = models.ForeignKey(Community, on_delete=models.CASCADE, related_name="message_reports")
    message_id = models.CharField(max_length=40, db_index=True)
    sender_name = models.CharField(max_length=150, blank=True)
    snapshot = models.CharField(max_length=300, blank=True)
    reporter = models.ForeignKey(U, on_delete=models.CASCADE, related_name="message_reports")
    reason = models.CharField(max_length=12, choices=Report.Reason.choices)
    details = models.CharField(max_length=500, blank=True)
    status = models.CharField(max_length=10, default="open", db_index=True)
    resolved_by = models.ForeignKey(U, null=True, blank=True, on_delete=models.SET_NULL, related_name="message_reports_resolved")
    created_at = models.DateTimeField(auto_now_add=True)

    class Meta:
        ordering = ("-created_at",)
        constraints = [models.UniqueConstraint(fields=["message_id", "reporter"], name="one_report_per_message_per_person")]


class PushSubscription(models.Model):
    """One browser that agreed to get alerts while Studify is closed."""

    user = models.ForeignKey(U, on_delete=models.CASCADE, related_name="push_subscriptions")
    endpoint = models.CharField(max_length=600, unique=True)
    p256dh = models.CharField(max_length=200)
    auth = models.CharField(max_length=100)
    created_at = models.DateTimeField(auto_now_add=True)
