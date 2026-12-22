"""Web Push alerts for people who are not looking at Studify. Off unless VAPID keys are set (python manage.py generate_vapid)."""
import ipaddress
import json
import logging
import socket
import threading
import time
from urllib.parse import urlsplit

import requests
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


def endpoint_allowed(url: str, resolve: bool = False) -> bool:
    """The server POSTs to whatever endpoint a browser sends, so it must be a public https address (no internal services).
    `resolve` also looks the name up, to refuse names that point inside the network."""
    try:
        parts = urlsplit(url)
        host, port = (parts.hostname or "").rstrip("."), parts.port or 443
    except ValueError:
        return False
    if parts.scheme != "https" or parts.username or parts.password or not host:
        return False
    if host == "localhost" or host.endswith((".localhost", ".local", ".internal")):
        return False
    try:
        return ipaddress.ip_address(host).is_global
    except ValueError:
        pass  # a name, not an address
    if "." not in host or host.replace(".", "").isdigit():  # internal short names and odd numeric forms
        return False
    if resolve:
        try:
            found = socket.getaddrinfo(host, port, proto=socket.IPPROTO_TCP)
        except OSError:
            return True  # cannot be looked up: the send itself will fail and be retried
        return all(ipaddress.ip_address(item[4][0].split("%")[0]).is_global for item in found)
    return True


class NoRedirectSession(requests.Session):
    """A push address is checked before sending; following its redirect would skip that check."""

    def post(self, url, **kwargs):
        kwargs["allow_redirects"] = False
        return super().post(url, **kwargs)


def _deliver(items, payload, close=True):
    """items: list of (subscription id, endpoint, p256dh, auth). Temporary failures (network, 429, 5xx) are retried twice; a browser that
    unsubscribed (404/410) is forgotten; anything else is logged. `close` is only for the background thread's own database connection."""
    try:
        data = json.dumps(payload)
        pause = float(getattr(settings, "PUSH_RETRY_SECONDS", 1))
        for sid, endpoint, p256dh, auth in items:
            if not endpoint_allowed(endpoint, resolve=True):
                log.warning("push skipped: subscription %s does not point to a public address", sid)
                continue
            for attempt in range(3):
                try:
                    webpush({"endpoint": endpoint, "keys": {"p256dh": p256dh, "auth": auth}}, data=data, vapid_private_key=settings.VAPID_PRIVATE_KEY,
                            vapid_claims={"sub": settings.VAPID_CLAIMS_SUB}, ttl=3600, timeout=10, requests_session=NoRedirectSession())
                    break
                except WebPushException as exc:
                    code = getattr(getattr(exc, "response", None), "status_code", None)
                    if code in (404, 410):  # the browser unsubscribed: forget it
                        PushSubscription.objects.filter(pk=sid).delete()
                        break
                    if (code is None or code == 429 or code >= 500) and attempt < 2:
                        time.sleep(pause * (attempt + 1))
                        continue
                    log.warning("push failed (%s): %s", code, exc)
                    break
                except (requests.ConnectionError, requests.Timeout) as exc:  # pywebpush passes these through unwrapped
                    if attempt < 2:
                        time.sleep(pause * (attempt + 1))
                        continue
                    log.warning("push failed after 3 tries: %s", type(exc).__name__)
                    break
                except Exception:  # noqa: BLE001 - alerts must never break chat
                    log.exception("push error")
                    break
    finally:
        if close:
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
        _deliver(items, payload, close=False)
    else:
        threading.Thread(target=_deliver, args=(items, payload), daemon=True).start()
