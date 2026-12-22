from django.conf import settings


def client_ip(request) -> str:
    """The caller's address for rate limits, lockouts and audit logs.

    `X-Forwarded-For` is written by the CALLER too, so its first entry can be forged. Only the entry added by our own proxy is trusted:
    with TRUSTED_PROXY_COUNT=1 (Render, most hosts) that is the last entry. With 0 (local work) only the socket address is used.
    """
    n = settings.TRUSTED_PROXY_COUNT
    if n > 0:
        parts = [p.strip() for p in request.META.get("HTTP_X_FORWARDED_FOR", "").split(",") if p.strip()]
        if len(parts) >= n:
            return parts[-n][:64]
    return (request.META.get("REMOTE_ADDR", "") or "unknown")[:64]
