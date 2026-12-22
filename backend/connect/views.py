import base64
import io
import secrets
import uuid
from datetime import timedelta

from django.conf import settings
from django.contrib.auth import get_user_model
from django.core.cache import cache
from django.core.files.base import ContentFile
from django.core.files.storage import storages
from django.utils import timezone
from django.utils.dateparse import parse_datetime
from django.db.models import Count, Q
from django.http import HttpResponse
from rest_framework import serializers, status, viewsets
from rest_framework.decorators import action
from rest_framework.pagination import PageNumberPagination
from rest_framework.response import Response
from rest_framework.views import APIView

from accounts.admin_views import audit
from accounts.models import Role
from accounts.permissions import HasRole, get_role

from . import push
from .models import ChatRead, PushSubscription, Comment, Community, EventRSVP, MessageReport, Membership, PollVote, Post, Presence, Reaction, Report, Resource, Review, StudyEvent

from storage import docstore  # noqa: E402

MOD_ROLES = (Role.MODERATOR, Role.ADMIN, Role.SUPER_ADMIN)
IsModerator = HasRole.of(*MOD_ROLES)


def is_mod(user):
    return get_role(user) in MOD_ROLES


class Page(PageNumberPagination):
    page_size = 20
    page_size_query_param = "page_size"
    max_page_size = 50


def author_name(u):
    return u.get_full_name() or u.username


ONLINE_SECONDS = 120
REACTIONS = ("👍", "❤️", "😂", "😮", "😢", "🙏", "🔥", "🎉", "💡", "✅")


def touch(user):
    """Record that the student is active (at most one write per 30 seconds)."""
    key = f"presence:{user.id}"
    if not cache.get(key):
        Presence.objects.update_or_create(user=user, defaults={"seen_at": timezone.now()})
        cache.set(key, 1, 30)


def is_online(seen_at):
    return bool(seen_at and (timezone.now() - seen_at).total_seconds() < ONLINE_SECONDS)


def _last_message(cid, uid, read_at, handle=""):
    """Newest message, how many of the latest 100 are unread and not mine, and whether any unread one @mentions me."""
    rows = docstore.find(0, "chat", limit=100, key=f"c{cid}")
    if not rows:
        return None, 0, False
    d = rows[0]["data"]
    last = {"text": d.get("text") or ("🎤 Voice note" if d.get("kind") == "voice" else "📎 " + d["file"]["name"] if d.get("file") else ("📊 Poll" if d.get("kind") == "poll" else "")),
            "sender_name": d.get("sender_name", ""), "mine": d.get("sender") == uid, "at": rows[0]["created_at"]}
    new = [r for r in rows if r["data"].get("sender") != uid and (read_at is None or r["created_at"] > read_at)]
    tag = f"@{handle.lower()}" if handle else ""
    return last, len(new), bool(tag and any(tag in (r["data"].get("text") or "").lower() for r in new))


class CommunitySerializer(serializers.ModelSerializer):
    members = serializers.IntegerField(read_only=True)
    joined = serializers.SerializerMethodField()
    display_name = serializers.SerializerMethodField()
    peer = serializers.SerializerMethodField()
    last = serializers.SerializerMethodField()
    unread = serializers.SerializerMethodField()
    mention = serializers.SerializerMethodField()
    invite_code = serializers.SerializerMethodField()
    owner = serializers.SerializerMethodField()
    pinned = serializers.JSONField(read_only=True)
    can_manage = serializers.SerializerMethodField()
    muted = serializers.SerializerMethodField()
    has_photo = serializers.SerializerMethodField()

    class Meta:
        model = Community
        fields = ("id", "name", "display_name", "description", "category", "kind", "emoji", "members", "joined", "peer", "last", "unread", "mention", "invite_code", "owner", "pinned", "can_manage", "muted", "has_photo", "photo_v")
        read_only_fields = ("kind",)

    def _joined(self, obj):
        return obj.id in self.context.get("joined_ids", set())

    def get_joined(self, obj):
        return self._joined(obj)

    def get_display_name(self, obj):
        if obj.kind == Community.Kind.DM:
            p = self.context.get("dm_peers", {}).get(obj.id)
            return author_name(p) if p else "Direct message"
        return obj.name

    def get_peer(self, obj):
        p = self.context.get("dm_peers", {}).get(obj.id) if obj.kind == Community.Kind.DM else None
        if not p:
            return None
        seen = getattr(getattr(p, "presence", None), "seen_at", None)
        return {"id": p.id, "name": author_name(p), "online": is_online(seen)}

    def _meta(self, obj):
        cache_ = self.context.setdefault("_meta", {})
        if obj.id not in cache_:
            me = self.context["request"].user
            cache_[obj.id] = _last_message(obj.id, me.id, self.context.get("reads", {}).get(obj.id), (author_name(me).split() or [""])[0]) if self._joined(obj) else (None, 0, False)
        return cache_[obj.id]

    def get_last(self, obj): return self._meta(obj)[0]
    def get_unread(self, obj): return self._meta(obj)[1]
    def get_mention(self, obj): return self._meta(obj)[2]
    def get_owner(self, obj): return obj.created_by_id == self.context["request"].user.id
    def get_has_photo(self, obj): return bool(obj.photo_path)
    def get_muted(self, obj): return obj.id in self.context.get("muted_ids", set())

    def get_can_manage(self, obj):
        if obj.kind == Community.Kind.DM:
            return self._joined(obj)
        return self._joined(obj) and (obj.created_by_id == self.context["request"].user.id or obj.id in self.context.get("mod_ids", set()) or is_mod(self.context["request"].user))
    def get_invite_code(self, obj): return obj.invite_code if self._joined(obj) and obj.kind == Community.Kind.GROUP else ""


class PostSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()
    comment_count = serializers.IntegerField(read_only=True)
    mine = serializers.SerializerMethodField()

    class Meta:
        model = Post
        fields = ("id", "community", "kind", "title", "body", "solved", "author_name", "created_at", "comment_count", "mine")
        read_only_fields = ("solved", "author_name", "created_at", "comment_count", "mine")

    def get_author_name(self, o): return author_name(o.author)
    def get_mine(self, o): return o.author_id == self.context["request"].user.id


class CommentSerializer(serializers.ModelSerializer):
    author_name = serializers.SerializerMethodField()
    mine = serializers.SerializerMethodField()

    class Meta:
        model = Comment
        fields = ("id", "post", "body", "author_name", "created_at", "mine")
        read_only_fields = ("author_name", "created_at", "mine")

    def get_author_name(self, o): return author_name(o.author)
    def get_mine(self, o): return o.author_id == self.context["request"].user.id


class ResourceSerializer(serializers.ModelSerializer):
    owner_name = serializers.SerializerMethodField()

    class Meta:
        model = Resource
        fields = ("id", "title", "subject", "description", "url", "source", "i_own_or_may_share", "status", "owner_name", "created_at")
        read_only_fields = ("status", "owner_name", "created_at")

    def get_owner_name(self, o): return author_name(o.owner)

    def validate_url(self, v):
        if not v.lower().startswith("https://"):
            raise serializers.ValidationError("Only https links are allowed.")
        return v

    def validate(self, data):
        if not data.get("i_own_or_may_share"):
            raise serializers.ValidationError("Confirm you made this or have the right to share it.")
        if not data.get("source", "").strip():
            raise serializers.ValidationError("State the source of this material.")
        return data


class CommunityViewSet(viewsets.ModelViewSet):
    serializer_class = CommunitySerializer
    pagination_class = Page
    http_method_names = ["get", "post", "head", "options"]

    def get_queryset(self):
        me = self.request.user
        mine = Membership.objects.filter(user=me).values("community_id")
        # Direct messages are private: only the two people in them ever see them.
        qs = Community.objects.annotate(members=Count("memberships")).filter(Q(kind="group") | Q(id__in=mine)).order_by("name")
        if self.request.query_params.get("mine"):
            qs = qs.filter(id__in=mine)
        q = self.request.query_params.get("q", "").strip()
        return qs.filter(Q(name__icontains=q) | Q(category__icontains=q)) if q else qs

    def get_serializer_context(self):
        ctx = super().get_serializer_context()
        me = self.request.user
        touch(me)
        mine = list(Membership.objects.filter(user=me).values_list("community_id", "is_mod", "muted"))
        ctx["joined_ids"] = {c for c, _, _ in mine}
        ctx["mod_ids"] = {c for c, m, _ in mine if m}
        ctx["muted_ids"] = {c for c, _, x in mine if x}
        ctx["reads"] = {r.community_id: r.read_at for r in ChatRead.objects.filter(user=me)}
        peers = Membership.objects.filter(community__kind="dm", community_id__in=ctx["joined_ids"]).exclude(user=me).select_related("user", "user__presence")
        ctx["dm_peers"] = {m.community_id: m.user for m in peers}
        return ctx

    def perform_create(self, serializer):
        c = serializer.save(created_by=self.request.user, kind=Community.Kind.GROUP, invite_code=secrets.token_urlsafe(6))
        Membership.objects.create(community=c, user=self.request.user)

    @action(detail=True, methods=["post"])
    def join(self, request, pk=None):
        c = self.get_object()
        Membership.objects.get_or_create(community=c, user=request.user)
        return Response({"joined": True})

    @action(detail=True, methods=["post"])
    def leave(self, request, pk=None):
        Membership.objects.filter(community=self.get_object(), user=request.user).delete()
        return Response({"joined": False})


class JoinCodeView(APIView):
    """Join a group from an invite link: POST {code}."""

    def post(self, request):
        code = str(request.data.get("code", "")).strip()
        c = Community.objects.filter(invite_code=code, kind="group").first() if code else None
        if c is None:
            return Response({"message": "That invite link is not valid any more."}, status=status.HTTP_404_NOT_FOUND)
        Membership.objects.get_or_create(community=c, user=request.user)
        return Response({"id": c.id, "name": c.name})


def _lookup_allowed(user):
    """Email lookups are limited so nobody can use them to test which addresses have an account."""
    key = f"lookups:{user.id}"
    n = cache.get(key, 0)
    if n >= 20:
        return False
    cache.set(key, n + 1, 3600)
    return True


NOT_FOUND = "We couldn't find a Studify account for that email or ID. Check it or ask them to sign up."
TOO_MANY = "You have searched for a lot of people. Please try again in an hour."


class DirectView(APIView):
    """Start (or reopen) a private 1-to-1 chat with a classmate by email, username or personal ID."""

    def post(self, request):
        if not _lookup_allowed(request.user):
            return Response({"message": TOO_MANY}, status=status.HTTP_429_TOO_MANY_REQUESTS)
        who = str(request.data.get("identifier") or request.data.get("email", "")).strip()
        other = get_user_model().objects.filter(
            Q(email__iexact=who) | Q(username__iexact=who) | Q(profile__personal_id__iexact=who)
        ).first() if who else None
        if other is None:
            return Response({"message": NOT_FOUND}, status=status.HTTP_404_NOT_FOUND)
        if other.id == request.user.id:
            return Response({"message": "That is your own account."}, status=status.HTTP_400_BAD_REQUEST)
        a, b = sorted((request.user.id, other.id))
        c, _ = Community.objects.get_or_create(name=f"dm:{a}-{b}", defaults={"kind": Community.Kind.DM, "category": "Direct", "created_by": request.user})
        Membership.objects.get_or_create(community=c, user=request.user)
        Membership.objects.get_or_create(community=c, user=other)
        return Response({"id": c.id, "name": author_name(other)}, status=status.HTTP_201_CREATED)


def not_others_dms(user, prefix=""):
    """Posts and comments inside a direct message are only for the two people in it."""
    mine = Membership.objects.filter(user=user).values("community_id")
    return Q(**{f"{prefix}community__kind": "group"}) | Q(**{f"{prefix}community_id__in": mine})


class PostViewSet(viewsets.ModelViewSet):
    serializer_class = PostSerializer
    pagination_class = Page
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        qs = Post.objects.filter(not_others_dms(self.request.user), is_hidden=False).select_related("author").annotate(comment_count=Count("comments", filter=Q(comments__is_hidden=False)))
        c = self.request.query_params.get("community")
        return qs.filter(community_id=c) if c else qs

    def perform_create(self, serializer):
        if not Membership.objects.filter(community=serializer.validated_data["community"], user=self.request.user).exists():
            raise serializers.ValidationError({"community": "Join this community before posting."})
        serializer.save(author=self.request.user)

    def destroy(self, request, *args, **kwargs):
        post = self.get_object()
        if post.author_id != request.user.id and not is_mod(request.user):
            return Response({"message": "Not allowed."}, status=status.HTTP_403_FORBIDDEN)
        post.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"])
    def solve(self, request, pk=None):
        """The person who asked marks their question as answered (or re-opens it)."""
        post = self.get_object()
        if post.author_id != request.user.id and not is_mod(request.user):
            return Response({"message": "Only the person who asked can mark this solved."}, status=status.HTTP_403_FORBIDDEN)
        post.solved = not post.solved
        post.save(update_fields=["solved"])
        return Response({"solved": post.solved})


class CommentViewSet(viewsets.ModelViewSet):
    serializer_class = CommentSerializer
    pagination_class = Page
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        qs = Comment.objects.filter(not_others_dms(self.request.user, "post__"), is_hidden=False, post__is_hidden=False).select_related("author")
        p = self.request.query_params.get("post")
        return qs.filter(post_id=p) if p else qs

    def perform_create(self, serializer):
        post = serializer.validated_data["post"]
        if post.is_hidden or not Membership.objects.filter(community=post.community, user=self.request.user).exists():
            raise serializers.ValidationError({"post": "Join the community to comment."})
        serializer.save(author=self.request.user)

    def destroy(self, request, *args, **kwargs):
        c = self.get_object()
        if c.author_id != request.user.id and not is_mod(request.user):
            return Response({"message": "Not allowed."}, status=status.HTTP_403_FORBIDDEN)
        c.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ResourceViewSet(viewsets.ModelViewSet):
    """Everyone sees approved items; owners also see their own pending ones; moderators see all."""
    serializer_class = ResourceSerializer
    pagination_class = Page
    http_method_names = ["get", "post", "delete", "head", "options"]

    def get_queryset(self):
        u = self.request.user
        qs = Resource.objects.select_related("owner")
        qs = qs if is_mod(u) else qs.filter(Q(status="approved") | Q(owner=u))
        s = self.request.query_params.get("q", "").strip()
        return qs.filter(Q(title__icontains=s) | Q(subject__icontains=s)) if s else qs

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    def destroy(self, request, *args, **kwargs):
        r = self.get_object()
        if r.owner_id != request.user.id and not is_mod(request.user):
            return Response({"message": "Not allowed."}, status=status.HTTP_403_FORBIDDEN)
        r.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)

    @action(detail=True, methods=["post"], permission_classes=[IsModerator])
    def review(self, request, pk=None):
        r = self.get_object()
        decision = request.data.get("decision")
        if decision not in ("approved", "rejected"):
            return Response({"message": "decision must be approved or rejected."}, status=status.HTTP_400_BAD_REQUEST)
        r.status = decision; r.save(update_fields=["status"])
        audit(request, f"resource_{decision}", r.owner, resource_id=r.id)
        return Response(ResourceSerializer(r, context={"request": request}).data)


TARGETS = {"post": Post, "comment": Comment, "resource": Resource}


class ReportView(APIView):
    def post(self, request):
        t, tid = request.data.get("target_type"), request.data.get("target_id")
        if t not in TARGETS or not str(tid).isdigit() or not TARGETS[t].objects.filter(id=tid).exists():
            return Response({"message": "Content not found."}, status=status.HTTP_404_NOT_FOUND)
        reason = request.data.get("reason")
        if reason not in Report.Reason.values:
            return Response({"message": "Choose a valid reason."}, status=status.HTTP_400_BAD_REQUEST)
        _, created = Report.objects.get_or_create(reporter=request.user, target_type=t, target_id=int(tid),
                                                  defaults={"reason": reason, "details": str(request.data.get("details", ""))[:500]})
        return Response({"reported": True, "duplicate": not created}, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class ReportQueueView(APIView):
    permission_classes = (IsModerator,)

    def get(self, request):
        rows = Report.objects.filter(status="open")[:100]
        return Response({"results": [{"id": r.id, "target_type": r.target_type, "target_id": r.target_id, "reason": r.reason, "details": r.details, "at": r.created_at} for r in rows]})

    def post(self, request):
        r = Report.objects.filter(id=request.data.get("report_id"), status="open").first()
        if not r:
            return Response({"message": "Report not found."}, status=status.HTTP_404_NOT_FOUND)
        if request.data.get("hide") and r.target_type in ("post", "comment"):
            TARGETS[r.target_type].objects.filter(id=r.target_id).update(is_hidden=True)
        r.status, r.resolved_by = "resolved", request.user
        r.save(update_fields=["status", "resolved_by"])
        audit(request, "report_resolved", None, report_id=r.id, hid=bool(request.data.get("hide")))
        return Response({"resolved": True})


class ReviewSerializer(serializers.ModelSerializer):
    author = serializers.SerializerMethodField()
    avatarText = serializers.SerializerMethodField()
    isVerified = serializers.SerializerMethodField()
    date = serializers.DateTimeField(source="created_at", read_only=True)

    class Meta:
        model = Review
        fields = ("id", "author", "course", "rating", "comment", "date", "isVerified", "avatarText")
        read_only_fields = ("id", "author", "date", "isVerified", "avatarText")

    def get_author(self, o): return author_name(o.owner)
    def get_isVerified(self, o): return True  # means: written by a signed-in Studify account, nothing more
    def get_avatarText(self, o): return "".join(w[0] for w in author_name(o.owner).split()[:2]).upper() or "S"

    def validate_rating(self, v):
        if not 1 <= v <= 5:
            raise serializers.ValidationError("Rating must be 1-5.")
        return v

    def validate_comment(self, v):
        v = v.strip()
        if len(v) < 10:
            raise serializers.ValidationError("Please write at least a sentence (10 characters).")
        return v


class ReviewViewSet(viewsets.ModelViewSet):
    serializer_class = ReviewSerializer
    http_method_names = ["get", "post", "head", "options"]
    pagination_class = None

    def get_permissions(self):
        from rest_framework import permissions
        if self.action in ("list", "retrieve"):
            return [permissions.AllowAny()]
        return super().get_permissions()  # create = signed-in (default); hide = moderator (set on the action)

    def get_queryset(self):
        return Review.objects.filter(is_hidden=False).select_related("owner")

    def create(self, request, *args, **kwargs):
        if Review.objects.filter(owner=request.user).exists():
            return Response({"message": "You've already reviewed Studify. Thank you!"}, status=status.HTTP_409_CONFLICT)
        return super().create(request, *args, **kwargs)

    def perform_create(self, serializer):
        serializer.save(owner=self.request.user)

    @action(detail=True, methods=["post"], permission_classes=[IsModerator])
    def hide(self, request, pk=None):
        r = Review.objects.filter(pk=pk).first()
        if not r:
            return Response({"message": "Not found."}, status=status.HTTP_404_NOT_FOUND)
        r.is_hidden = True; r.save(update_fields=["is_hidden"])
        audit(request, "review_hidden", r.owner, review_id=r.id)
        return Response({"hidden": True})


# ---------------------------------------------------------------- Community chat, members, polls, events and shared files
# Messages and attached files live in MongoDB (SQLite/PostgreSQL fallback) through storage.docstore, shared by key "c<community id>".
from storage.views import file_response, read_upload, safe_name  # noqa: E402


def _member_or_403(request, pk):
    community = Community.objects.filter(pk=pk).first()
    if community is None:
        return None, Response({"message": "Community not found."}, status=status.HTTP_404_NOT_FOUND)
    if not Membership.objects.filter(community=community, user=request.user).exists():
        return None, Response({"message": "Join this community first."}, status=status.HTTP_403_FORBIDDEN)
    return community, None


def _int_or_none(value):
    """A client-supplied user id: a plain whole number, or None (never lets a bad value reach the database)."""
    try:
        text = str(value).strip()
        return int(text) if text.isdigit() and len(text) < 12 else None
    except (TypeError, ValueError):
        return None


def _can_manage(user, community):
    """Owner and moderators run a group; in a private 1-to-1 chat both people may."""
    return (community.kind == Community.Kind.DM or community.created_by_id == user.id or is_mod(user)
            or Membership.objects.filter(community=community, user=user, is_mod=True).exists())


def _message(r, uid, reacts, votes):
    d = r["data"]
    kind = d.get("kind", "text")
    out = {"id": r["id"], "kind": kind, "text": d.get("text", ""), "file": d.get("file"), "reply": d.get("reply"), "sender_id": d.get("sender"),
           "sender_name": d.get("sender_name", ""), "mine": d.get("sender") == uid, "created_at": r["created_at"], "edited": bool(d.get("edited")),
           "reactions": [{"emoji": e, "count": len(u), "mine": uid in u} for e, u in reacts.get(r["id"], {}).items()]}
    if kind == "voice":
        out["duration"] = d.get("duration", 0)
    if kind == "poll":
        opts, vs = d["poll"]["options"], votes.get(r["id"], [])
        out["poll"] = {"question": d["poll"]["question"], "total": len(vs), "my_vote": next((v.option for v in vs if v.user_id == uid), None),
                       "options": [{"text": t, "votes": sum(1 for v in vs if v.option == i)} for i, t in enumerate(opts)]}
    return out


def _find_message(community, msg_id):
    r = docstore.get_one(0, "chat", msg_id)
    return r if r and r["key"] == f"c{community.id}" else None


def _snippet(d):
    return (d.get("text") or ("🎤 Voice note" if d.get("kind") == "voice" else "📎 " + d["file"]["name"] if d.get("file") else "📊 Poll"))[:120]


AUDIO_TYPES = {"webm": "audio/webm", "ogg": "audio/ogg", "m4a": "audio/mp4", "mp4": "audio/mp4", "mp3": "audio/mpeg", "wav": "audio/wav"}
MAX_VOICE_SECONDS = 300


def _looks_like_audio(ext, raw):
    """Check the first bytes so a renamed file cannot pass as a voice note."""
    head = raw[:12]
    return {"webm": head.startswith(b"\x1aE\xdf\xa3"), "ogg": head.startswith(b"OggS"), "m4a": head[4:8] == b"ftyp", "mp4": head[4:8] == b"ftyp",
            "mp3": head.startswith(b"ID3") or (len(head) > 1 and head[0] == 0xFF and head[1] & 0xE0 == 0xE0), "wav": head.startswith(b"RIFF")}.get(ext, False)


def read_voice(upload):
    if upload.size > 5_000_000:
        raise ValueError("That voice note is too long. Keep it under about 4 minutes.")
    ext = (upload.name.rsplit(".", 1)[-1] if "." in upload.name else "").lower()
    raw = upload.read()
    if ext not in AUDIO_TYPES or not _looks_like_audio(ext, raw):
        raise ValueError("That does not look like a voice recording.")
    return f"voice-note.{ext}", AUDIO_TYPES[ext], raw


def save_chat_file(community_id, name, mime, raw):
    """Write the bytes to private storage and keep only a small record in the document store."""
    path = storages["private"].save(f"chat/{community_id}/{uuid.uuid4().hex}-{safe_name(name)}", ContentFile(raw))
    return docstore.put(0, "chatfile", {"name": name, "content_type": mime, "size": len(raw), "path": path}, key=f"c{community_id}")


def drop_chat_file(file_id):
    """Remove a chat file (bytes and record). Older files saved inside the database are handled too."""
    rec = docstore.get_one(0, "chatfile", file_id) if file_id else None
    if rec:
        if rec["data"].get("path"):
            try:
                storages["private"].delete(rec["data"]["path"])
            except Exception:  # noqa: BLE001 - a missing blob must never block deleting the message
                pass
        docstore.delete(0, "chatfile", file_id)


class ChatView(APIView):
    """WhatsApp-style group chat. Poll GET every few seconds; POST text, a reply, a call link and/or one file (max 5 MB)."""

    def get(self, request, pk):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        touch(request.user)
        ChatRead.objects.update_or_create(community=community, user=request.user, defaults={"read_at": timezone.now()})
        try:
            limit = max(20, min(int(request.query_params.get("limit", 100)), 500))
        except ValueError:
            limit = 100
        found = docstore.find(0, "chat", limit=limit, key=f"c{community.id}")
        rows = list(reversed(found))
        ids = [r["id"] for r in rows]
        reacts, votes = {}, {}
        for x in Reaction.objects.filter(community=community, message_id__in=ids):
            reacts.setdefault(x.message_id, {}).setdefault(x.emoji, []).append(x.user_id)
        for v in PollVote.objects.filter(community=community, message_id__in=ids):
            votes.setdefault(v.message_id, []).append(v)
        now = timezone.now().timestamp()
        typing = [n for u, (n, t) in cache.get(f"typing:{community.id}", {}).items() if u != request.user.id and now - t < 5]
        return Response({"results": [_message(r, request.user.id, reacts, votes) for r in rows], "typing": typing, "pinned": community.pinned or None, "has_more": len(found) >= limit})

    def post(self, request, pk):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        rate = f"rate:{request.user.id}"
        n = cache.get(rate, 0)
        if n >= 40:
            return Response({"message": "Slow down a little. You are sending a lot of messages."}, status=status.HTTP_429_TOO_MANY_REQUESTS)
        cache.set(rate, n + 1, 60)
        text = str(request.data.get("text", "")).strip()[:2000]
        kind = {"call": "call", "voice": "voice"}.get(request.data.get("kind"), "text")
        if kind == "call" and not text.startswith("https://meet.jit.si/"):
            return Response({"message": "Study calls use a meet.jit.si link."}, status=status.HTTP_400_BAD_REQUEST)
        upload, attached = request.FILES.get("file"), None
        if kind == "voice" and upload is None:
            return Response({"message": "Record something first."}, status=status.HTTP_400_BAD_REQUEST)
        if not text and upload is None:
            return Response({"message": "Type a message or attach a file."}, status=status.HTTP_400_BAD_REQUEST)
        reply = None
        if request.data.get("reply_to"):
            target = _find_message(community, str(request.data["reply_to"]))
            if target:
                reply = {"id": target["id"], "name": target["data"].get("sender_name", ""), "text": _snippet(target["data"])}
        if upload is not None:
            try:
                name, mime, raw = read_voice(upload) if kind == "voice" else read_upload(upload)
            except ValueError as exc:
                return Response({"message": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
            try:
                from config.scan import scan

                scan(raw)
            except ValueError as exc:
                return Response({"message": str(exc)}, status=status.HTTP_400_BAD_REQUEST)
            fid = save_chat_file(community.id, name, mime, raw)
            attached = {"id": fid, "name": name, "size": len(raw), "content_type": mime}
        try:
            seconds = max(0, min(int(request.data.get("duration", 0)), MAX_VOICE_SECONDS)) if kind == "voice" else 0
        except (TypeError, ValueError):
            seconds = 0
        mid = docstore.put(0, "chat", {"sender": request.user.id, "sender_name": author_name(request.user), "text": text, "file": attached, "kind": kind, "reply": reply, "duration": seconds}, key=f"c{community.id}")
        cache.delete(f"typing:{community.id}")
        who = author_name(request.user)
        what = text or ("🎤 Voice note" if kind == "voice" else "📎 " + attached["name"] if attached else "")
        push.notify_offline_members(community, request.user, who if community.kind == Community.Kind.DM else community.name, what if community.kind == Community.Kind.DM else f"{who}: {what}")
        return Response({"ok": True, "id": mid}, status=status.HTTP_201_CREATED)


class MessageView(APIView):
    def patch(self, request, pk, msg_id):
        """Edit the text of your own message."""
        community, err = _member_or_403(request, pk)
        if err:
            return err
        m = _find_message(community, msg_id)
        if not m or m["data"].get("sender") != request.user.id or m["data"].get("kind", "text") != "text":
            return Response({"message": "You can only edit your own text messages."}, status=status.HTTP_403_FORBIDDEN)
        text = str(request.data.get("text", "")).strip()[:2000]
        if not text and not m["data"].get("file"):
            return Response({"message": "A message cannot be empty."}, status=status.HTTP_400_BAD_REQUEST)
        docstore.update(0, "chat", msg_id, {**m["data"], "text": text, "edited": True})
        return Response({"ok": True})

    def delete(self, request, pk, msg_id):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        m = _find_message(community, msg_id)
        if not m:
            return Response({"message": "Message not found."}, status=status.HTTP_404_NOT_FOUND)
        if m["data"].get("sender") != request.user.id and not _can_manage(request.user, community):
            return Response({"message": "You can only delete your own messages."}, status=status.HTTP_403_FORBIDDEN)
        drop_chat_file((m["data"].get("file") or {}).get("id"))
        docstore.delete(0, "chat", msg_id)
        Reaction.objects.filter(message_id=msg_id).delete()
        PollVote.objects.filter(message_id=msg_id).delete()
        if (community.pinned or {}).get("id") == msg_id:
            community.pinned = {}
            community.save(update_fields=["pinned"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class ReactView(APIView):
    """Toggle an emoji reaction on a message: POST {emoji}."""

    def post(self, request, pk, msg_id):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        emoji = request.data.get("emoji")
        if emoji not in REACTIONS:
            return Response({"message": "That reaction is not available."}, status=status.HTTP_400_BAD_REQUEST)
        if not _find_message(community, msg_id):
            return Response({"message": "Message not found."}, status=status.HTTP_404_NOT_FOUND)
        obj, created = Reaction.objects.get_or_create(community=community, message_id=msg_id, user=request.user, emoji=emoji)
        if not created:
            obj.delete()
        return Response({"on": created})


class PinView(APIView):
    """Pin one message to the top of the chat: POST {message_id}. Send null to unpin."""

    def post(self, request, pk):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        if not _can_manage(request.user, community):
            return Response({"message": "Only the group owner can pin messages."}, status=status.HTTP_403_FORBIDDEN)
        mid = request.data.get("message_id")
        if not mid:
            community.pinned = {}
        else:
            m = _find_message(community, str(mid))
            if not m:
                return Response({"message": "Message not found."}, status=status.HTTP_404_NOT_FOUND)
            community.pinned = {"id": m["id"], "text": _snippet(m["data"]), "by": author_name(request.user)}
        community.save(update_fields=["pinned"])
        return Response({"pinned": community.pinned or None})


class PollView(APIView):
    """Post a poll (for example 'Which day for revision?'): POST {question, options[2..6]}."""

    def post(self, request, pk):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        q = str(request.data.get("question", "")).strip()[:200]
        raw = request.data.get("options") or []
        opts = [str(o).strip()[:80] for o in raw if str(o).strip()] if isinstance(raw, list) else []
        if not q or not 2 <= len(opts) <= 6:
            return Response({"message": "Add a question and 2 to 6 options."}, status=status.HTTP_400_BAD_REQUEST)
        docstore.put(0, "chat", {"sender": request.user.id, "sender_name": author_name(request.user), "text": "", "file": None, "kind": "poll", "reply": None,
                                 "poll": {"question": q, "options": opts}}, key=f"c{community.id}")
        return Response({"ok": True}, status=status.HTTP_201_CREATED)


class PollVoteView(APIView):
    def post(self, request, pk, msg_id):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        m = _find_message(community, msg_id)
        if not m or m["data"].get("kind") != "poll":
            return Response({"message": "Poll not found."}, status=status.HTTP_404_NOT_FOUND)
        try:
            opt = int(request.data.get("option"))
        except (TypeError, ValueError):
            opt = -1
        if not 0 <= opt < len(m["data"]["poll"]["options"]):
            return Response({"message": "Choose one of the options."}, status=status.HTTP_400_BAD_REQUEST)
        PollVote.objects.update_or_create(message_id=msg_id, user=request.user, defaults={"community": community, "option": opt})
        return Response({"voted": opt})


class TypingView(APIView):
    def post(self, request, pk):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        key = f"typing:{community.id}"
        who = cache.get(key, {})
        who[request.user.id] = (author_name(request.user), timezone.now().timestamp())
        cache.set(key, who, 10)
        return Response(status=status.HTTP_204_NO_CONTENT)


def _event(e, uid):
    going = list(e.rsvps.values_list("user_id", flat=True))
    return {"id": e.id, "title": e.title, "starts_at": e.starts_at, "link": e.link, "going": len(going), "mine_going": uid in going,
            "by": author_name(e.created_by) if e.created_by else "", "can_delete": e.created_by_id == uid}


class EventsView(APIView):
    """Study sessions, revision slots and deadlines for a group."""

    def get(self, request, pk):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        rows = community.events.filter(starts_at__gte=timezone.now() - timedelta(hours=2)).select_related("created_by").prefetch_related("rsvps")[:30]
        return Response({"results": [_event(e, request.user.id) for e in rows]})

    def post(self, request, pk):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        title = str(request.data.get("title", "")).strip()[:120]
        when = parse_datetime(str(request.data.get("starts_at", "")))
        link = str(request.data.get("link", "")).strip()
        if not title or when is None:
            return Response({"message": "Add a title and a date and time."}, status=status.HTTP_400_BAD_REQUEST)
        if timezone.is_naive(when):
            when = timezone.make_aware(when)
        if link and not link.lower().startswith("https://"):
            return Response({"message": "Only https links are allowed."}, status=status.HTTP_400_BAD_REQUEST)
        e = StudyEvent.objects.create(community=community, title=title, starts_at=when, link=link[:300], created_by=request.user)
        EventRSVP.objects.create(event=e, user=request.user)
        return Response(_event(e, request.user.id), status=status.HTTP_201_CREATED)


class EventRsvpView(APIView):
    def post(self, request, pk, event_id):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        e = community.events.filter(pk=event_id).first()
        if not e:
            return Response({"message": "Event not found."}, status=status.HTTP_404_NOT_FOUND)
        obj, created = EventRSVP.objects.get_or_create(event=e, user=request.user)
        if not created:
            obj.delete()
        return Response({"going": created})

    def delete(self, request, pk, event_id):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        e = community.events.filter(pk=event_id).first()
        if e and (e.created_by_id == request.user.id or _can_manage(request.user, community)):
            e.delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class ChatFileView(APIView):
    def get(self, request, pk, doc_id):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        r = docstore.get_one(0, "chatfile", doc_id)
        if not r or r["key"] != f"c{community.id}":
            return Response({"message": "File not found."}, status=status.HTTP_404_NOT_FOUND)
        d = r["data"]
        if not d.get("path"):  # older files were saved inside the database
            return file_response(d)
        try:
            with storages["private"].open(d["path"]) as fh:
                raw = fh.read()
        except Exception:  # noqa: BLE001
            return Response({"message": "That file is no longer available."}, status=status.HTTP_404_NOT_FOUND)
        resp = HttpResponse(raw, content_type=d.get("content_type") or "application/octet-stream")
        resp["Content-Disposition"] = f'attachment; filename="{safe_name(d.get("name"))}"'
        resp["X-Content-Type-Options"] = "nosniff"
        return resp


class MembersView(APIView):
    def get(self, request, pk):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        touch(request.user)
        rows = Membership.objects.filter(community=community).select_related("user", "user__presence").order_by("joined_at")
        return Response({"results": [{"id": m.user_id, "name": author_name(m.user), "email": m.user.email,
                                      "is_owner": m.user_id == community.created_by_id, "is_mod": m.is_mod, "me": m.user_id == request.user.id,
                                      "online": m.user_id == request.user.id or is_online(getattr(getattr(m.user, "presence", None), "seen_at", None))} for m in rows]})

    def post(self, request, pk):
        """Add a member by registered email, username or personal ID."""
        community, err = _member_or_403(request, pk)
        if err:
            return err
        if community.kind == Community.Kind.DM:
            return Response({"message": "Private chats have exactly two people."}, status=status.HTTP_400_BAD_REQUEST)
        if not _lookup_allowed(request.user):
            return Response({"message": TOO_MANY}, status=status.HTTP_429_TOO_MANY_REQUESTS)
        who = str(request.data.get("identifier") or request.data.get("email", "")).strip()
        user = get_user_model().objects.filter(
            Q(email__iexact=who) | Q(username__iexact=who) | Q(profile__personal_id__iexact=who)
        ).first() if who else None
        if user is not None:
            Membership.objects.get_or_create(community=community, user=user)
        # Same answer whether or not the account exists, so this box cannot be used to discover who is registered.
        return Response({"message": "Done. If that email or ID belongs to a Studify account, they are now in the group."})

    def delete(self, request, pk):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        if not _can_manage(request.user, community):
            return Response({"message": "Only the owner or a group moderator can remove members."}, status=status.HTTP_403_FORBIDDEN)
        uid = _int_or_none(request.data.get("user") or request.query_params.get("user"))
        if uid is None:
            return Response({"message": "Choose a member to remove."}, status=status.HTTP_400_BAD_REQUEST)
        if uid == community.created_by_id:
            return Response({"message": "The owner cannot be removed."}, status=status.HTTP_400_BAD_REQUEST)
        target_is_mod = Membership.objects.filter(community=community, user_id=uid, is_mod=True).exists()
        if target_is_mod and community.created_by_id != request.user.id and not is_mod(request.user):
            return Response({"message": "Only the owner can remove another moderator."}, status=status.HTTP_403_FORBIDDEN)
        Membership.objects.filter(community=community, user_id=uid).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)


class MessageReportView(APIView):
    """Report a chat message to the moderators: POST {reason, details}."""

    def post(self, request, pk, msg_id):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        m = _find_message(community, msg_id)
        if not m:
            return Response({"message": "Message not found."}, status=status.HTTP_404_NOT_FOUND)
        reason = request.data.get("reason")
        if reason not in Report.Reason.values:
            return Response({"message": "Choose a valid reason."}, status=status.HTTP_400_BAD_REQUEST)
        _, created = MessageReport.objects.get_or_create(message_id=msg_id, reporter=request.user, defaults={
            "community": community, "reason": reason, "details": str(request.data.get("details", ""))[:500],
            "sender_name": m["data"].get("sender_name", ""), "snapshot": _snippet(m["data"])[:300]})
        return Response({"reported": True, "duplicate": not created}, status=status.HTTP_201_CREATED if created else status.HTTP_200_OK)


class MessageReportQueueView(APIView):
    """Moderators: open chat reports, and resolve them (optionally deleting the message)."""

    permission_classes = (IsModerator,)

    def get(self, request):
        rows = MessageReport.objects.filter(status="open").select_related("community", "reporter")[:100]
        return Response({"results": [{"id": r.id, "community": r.community.display_name if hasattr(r.community, "display_name") else r.community.name, "community_id": r.community_id,
                                      "message_id": r.message_id, "sender": r.sender_name, "text": r.snapshot, "reason": r.reason, "details": r.details,
                                      "reporter": author_name(r.reporter), "at": r.created_at} for r in rows]})

    def post(self, request):
        r = MessageReport.objects.filter(id=request.data.get("report_id"), status="open").first()
        if not r:
            return Response({"message": "Report not found."}, status=status.HTTP_404_NOT_FOUND)
        if request.data.get("delete"):
            gone = docstore.get_one(0, "chat", r.message_id)
            if gone:
                drop_chat_file((gone["data"].get("file") or {}).get("id"))
            docstore.delete(0, "chat", r.message_id)
            Reaction.objects.filter(message_id=r.message_id).delete()
            PollVote.objects.filter(message_id=r.message_id).delete()
        MessageReport.objects.filter(message_id=r.message_id, status="open").update(status="resolved", resolved_by=request.user)
        audit(request, "message_report_resolved", None, report_id=r.id, deleted=bool(request.data.get("delete")))
        return Response({"resolved": True})


class InviteView(APIView):
    """The group owner replaces the invite code, which switches off every old link: POST."""

    def post(self, request, pk):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        if community.kind != Community.Kind.GROUP or (community.created_by_id != request.user.id and not is_mod(request.user)):
            return Response({"message": "Only the group owner can change the invite link."}, status=status.HTTP_403_FORBIDDEN)
        community.invite_code = secrets.token_urlsafe(9)
        community.save(update_fields=["invite_code"])
        return Response({"invite_code": community.invite_code})


class MemberRoleView(APIView):
    """The owner makes a member a group moderator, or takes it away: POST {user, mod}."""

    def post(self, request, pk):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        if community.kind != Community.Kind.GROUP or (community.created_by_id != request.user.id and not is_mod(request.user)):
            return Response({"message": "Only the group owner can choose moderators."}, status=status.HTTP_403_FORBIDDEN)
        m = Membership.objects.filter(community=community, user_id=_int_or_none(request.data.get("user"))).first()
        if m is None or m.user_id == community.created_by_id:
            return Response({"message": "Choose another member of this group."}, status=status.HTTP_400_BAD_REQUEST)
        m.is_mod = bool(request.data.get("mod"))
        m.save(update_fields=["is_mod"])
        return Response({"is_mod": m.is_mod})


class MuteView(APIView):
    """Stop (or resume) alerts from one chat: POST {muted}."""

    def post(self, request, pk):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        Membership.objects.filter(community=community, user=request.user).update(muted=bool(request.data.get("muted")))
        return Response({"muted": bool(request.data.get("muted"))})


PHOTO_MAX_BYTES = 3_000_000


class PhotoView(APIView):
    """Group picture. Anyone signed in can see a group's picture; the owner and moderators can change it."""

    def get(self, request, pk):
        community = Community.objects.filter(pk=pk).first()
        if community is None or not community.photo_path:
            return Response({"message": "No picture."}, status=status.HTTP_404_NOT_FOUND)
        if community.kind == Community.Kind.DM and not Membership.objects.filter(community=community, user=request.user).exists():
            return Response({"message": "No picture."}, status=status.HTTP_404_NOT_FOUND)
        try:
            with storages["private"].open(community.photo_path) as fh:
                raw = fh.read()
        except Exception:  # noqa: BLE001
            return Response({"message": "No picture."}, status=status.HTTP_404_NOT_FOUND)
        resp = HttpResponse(raw, content_type="image/jpeg")
        resp["Cache-Control"] = "private, max-age=86400"
        resp["X-Content-Type-Options"] = "nosniff"
        return resp

    def post(self, request, pk):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        if community.kind != Community.Kind.GROUP or not _can_manage(request.user, community):
            return Response({"message": "Only the owner or a moderator can change the group picture."}, status=status.HTTP_403_FORBIDDEN)
        up = request.FILES.get("photo")
        if up is None or up.size > PHOTO_MAX_BYTES:
            return Response({"message": "Choose a picture under 3 MB."}, status=status.HTTP_400_BAD_REQUEST)
        from PIL import Image, ImageOps
        try:
            raw = up.read()
            Image.open(io.BytesIO(raw)).verify()  # rejects anything that is not really an image
            img = ImageOps.exif_transpose(Image.open(io.BytesIO(raw))).convert("RGB")
            img = ImageOps.fit(img, (256, 256), Image.LANCZOS)
        except Exception:  # noqa: BLE001
            return Response({"message": "That file is not a picture we can use. Try a JPG or PNG."}, status=status.HTTP_400_BAD_REQUEST)
        out = io.BytesIO()
        img.save(out, "JPEG", quality=88)
        if community.photo_path:
            try:
                storages["private"].delete(community.photo_path)
            except Exception:  # noqa: BLE001
                pass
        community.photo_path = storages["private"].save(f"photos/{community.id}-{uuid.uuid4().hex[:8]}.jpg", ContentFile(out.getvalue()))
        community.photo_v += 1
        community.save(update_fields=["photo_path", "photo_v"])
        return Response({"photo_v": community.photo_v}, status=status.HTTP_201_CREATED)

    def delete(self, request, pk):
        community, err = _member_or_403(request, pk)
        if err:
            return err
        if not _can_manage(request.user, community):
            return Response({"message": "Only the owner or a moderator can change the group picture."}, status=status.HTTP_403_FORBIDDEN)
        if community.photo_path:
            try:
                storages["private"].delete(community.photo_path)
            except Exception:  # noqa: BLE001
                pass
        community.photo_path, community.photo_v = "", community.photo_v + 1
        community.save(update_fields=["photo_path", "photo_v"])
        return Response(status=status.HTTP_204_NO_CONTENT)


class PushKeyView(APIView):
    def get(self, request):
        return Response({"enabled": push.enabled(), "key": settings.VAPID_PUBLIC_KEY if push.enabled() else ""})


class PushSubscribeView(APIView):
    """Save or remove this browser for closed-tab alerts. POST {endpoint, keys:{p256dh, auth}} / DELETE {endpoint}."""

    def post(self, request):
        if not push.enabled():
            return Response({"message": "Alerts are not switched on for this server."}, status=status.HTTP_503_SERVICE_UNAVAILABLE)
        keys = request.data.get("keys")
        keys = keys if isinstance(keys, dict) else {}
        endpoint = str(request.data.get("endpoint", ""))
        if len(endpoint) > 600 or not push.endpoint_allowed(endpoint) or not keys.get("p256dh") or not keys.get("auth"):
            return Response({"message": "That subscription is not valid."}, status=status.HTTP_400_BAD_REQUEST)
        PushSubscription.objects.update_or_create(endpoint=endpoint, defaults={"user": request.user, "p256dh": str(keys["p256dh"])[:200], "auth": str(keys["auth"])[:100]})
        # A person has a handful of browsers. Keeping the newest 20 stops one account from filling the send queue.
        extra = list(PushSubscription.objects.filter(user=request.user).order_by("-id").values_list("id", flat=True)[20:])
        if extra:
            PushSubscription.objects.filter(id__in=extra).delete()
        return Response({"subscribed": True}, status=status.HTTP_201_CREATED)

    def delete(self, request):
        PushSubscription.objects.filter(user=request.user, endpoint=str(request.data.get("endpoint") or request.query_params.get("endpoint", ""))).delete()
        return Response(status=status.HTTP_204_NO_CONTENT)
