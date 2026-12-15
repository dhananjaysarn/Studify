"""Web Push alerts for people who are not looking at Studify. Off unless VAPID keys are set (python manage.py generate_vapid)."""
import json
import logging
import threading

from django.conf import settings
from django.db import close_old_connections
from django.utils import timezone

from .models import Membership, Presence, PushSubscription

log = logging.getLogger(__name__)
try:  # optional dependency
    from pywebpush import WebPushException, webpush
except ImportError:  # pragma: no cover
    webpush = None
    WebPushException = Exception


def enabled() -> bool:
    return bool(webpush and settings.VAPID_PUBLIC_KEY and settings.VAPID_PRIVATE_KEY)


def _deliver(items, payload):
    """items: list of (subscription id, endpoint, p256dh, auth)."""
    try:
        data = json.dumps(payload)
        for sid, endpoint, p256dh, auth in items:
            try:
                webpush({"endpoint": endpoint, "keys": {"p256dh": p256dh, "auth": auth}}, data=data, vapid_private_key=settings.VAPID_PRIVATE_KEY,
                        vapid_claims={"sub": settings.VAPID_CLAIMS_SUB}, ttl=3600)
            except WebPushException as exc:
                code = getattr(getattr(exc, "response", None), "status_code", None)
                if code in (404, 410):  # the browser unsubscribed: forget it
                    PushSubscription.objects.filter(pk=sid).delete()
                else:
                    log.warning("push failed (%s): %s", code, exc)
            except Exception:  # noqa: BLE001 - alerts must never break chat
                log.exception("push error")
    finally:
        close_old_connections()


def notify_offline_members(community, sender, title, body):
    """Alert members who are offline (not seen in the last 2 minutes), have not muted this chat, and are not the sender."""
    if not enabled():
        return
    recent = timezone.now() - timezone.timedelta(seconds=120)
    online = set(Presence.objects.filter(seen_at__gte=recent).values_list("user_id", flat=True))
    targets = Membership.objects.filter(community=community, muted=False).exclude(user=sender).exclude(user_id__in=online).values_list("user_id", flat=True)
    items = list(PushSubscription.objects.filter(user_id__in=list(targets)).values_list("id", "endpoint", "p256dh", "auth"))
    if not items:
        return
    payload = {"title": title[:60], "body": body[:120], "tag": f"chat-{community.id}", "url": "connect"}
    if getattr(settings, "PUSH_INLINE", False):
        _deliver(items, payload)
    else:
        threading.Thread(target=_deliver, args=(items, payload), daemon=True).start()
