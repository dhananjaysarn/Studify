"""Production operations: structured JSON logs with request ids, secret redaction, security-event log lines, a deep readiness check, optional Sentry.

 LOG_FORMAT=json|text (default json when DEBUG is off)   LOG_LEVEL (default INFO)   SENTRY_DSN (optional, needs `pip install sentry-sdk`)
 BACKUP_MAX_AGE_HOURS (default 48): readiness reports 'degraded' when the newest backup under BACKUP_DIR is older.
"""
import json
import logging
import os
import re
import shutil
import time
import uuid
from contextvars import ContextVar
from datetime import datetime, timezone
from pathlib import Path

request_id_var: ContextVar = ContextVar("request_id", default="-")
security_log = logging.getLogger("studify.security")
access_log = logging.getLogger("studify.access")

_SECRET = re.compile(
    r"(?i)(bearer\s+[\w\-.~+/=]{8,}|eyJ[\w\-]{8,}\.[\w\-]{8,}\.[\w\-]{4,}|"
    r"(?:password|passwd|secret|token|api[_-]?key|authorization|apikey|key)\s*[=:]\s*(?:bearer\s+)?[^\s,;&\"']{3,}|sk-[\w\-]{16,}|AIza[\w\-]{20,}|gsk_[\w]{16,}|nvapi-[\w\-]{16,})"
)


def redact(text) -> str:
    return _SECRET.sub("[redacted]", str(text))


class RedactFilter(logging.Filter):
    """Passwords, bearer tokens, JWTs and API keys never reach the logs, even if some code path formats them into a message."""

    def filter(self, record):
        record.msg = redact(record.getMessage())
        record.args = ()
        return True


class JsonFormatter(logging.Formatter):
    def format(self, record):
        out = {"ts": datetime.fromtimestamp(record.created, timezone.utc).isoformat(timespec="milliseconds"), "level": record.levelname,
               "logger": record.name, "msg": record.getMessage(), "request_id": request_id_var.get()}
        for k in ("method", "path", "status", "ms", "user", "event", "ip", "detail"):
            if hasattr(record, k):
                out[k] = getattr(record, k)
        if record.exc_info:
            out["exc"] = redact(self.formatException(record.exc_info))
        return json.dumps(out, default=str)


def logging_config(debug: bool) -> dict:
    fmt = os.getenv("LOG_FORMAT", "text" if debug else "json").lower()
    level = os.getenv("LOG_LEVEL", "INFO").upper()
    return {
        "version": 1, "disable_existing_loggers": False,
        "filters": {"redact": {"()": "config.ops.RedactFilter"}},
        "formatters": {"json": {"()": "config.ops.JsonFormatter"}, "text": {"format": "%(asctime)s %(levelname)s %(name)s %(message)s"}},
        "handlers": {"console": {"class": "logging.StreamHandler", "formatter": "json" if fmt == "json" else "text", "filters": ["redact"]}},
        "root": {"handlers": ["console"], "level": "WARNING"},
        "loggers": {
            "django": {"handlers": ["console"], "level": "WARNING", "propagate": False},
            "studify": {"handlers": ["console"], "level": level, "propagate": False},
            "ai": {"handlers": ["console"], "level": level, "propagate": False},
        },
    }


def init_sentry() -> bool:
    dsn = os.getenv("SENTRY_DSN", "").strip()
    if not dsn:
        return False
    try:
        import sentry_sdk

        sentry_sdk.init(dsn=dsn, send_default_pii=False, traces_sample_rate=float(os.getenv("SENTRY_TRACES", "0") or 0),
                        before_send=lambda event, hint: json.loads(redact(json.dumps(event, default=str))))
        return True
    except ImportError:
        logging.getLogger("studify").warning("SENTRY_DSN is set but sentry-sdk is not installed: pip install sentry-sdk")
        return False


def security_event(event: str, request=None, **detail) -> None:
    """One structured line per security-relevant happening (failed sign-in, lockout, role change...). Never put secrets in `detail`."""
    from accounts.netutil import client_ip

    user = getattr(getattr(request, "user", None), "id", None)
    security_log.warning(event, extra={"event": event, "ip": client_ip(request) if request is not None else "", "user": user, "detail": redact(json.dumps(detail, default=str))})


class RequestLogMiddleware:
    """Gives every request an id (returned as X-Request-ID, echoed into every log line) and writes one access line without query string."""

    def __init__(self, get_response):
        self.get_response = get_response

    def __call__(self, request):
        incoming = request.META.get("HTTP_X_REQUEST_ID", "")
        rid = incoming if re.fullmatch(r"[\w\-]{8,64}", incoming) else uuid.uuid4().hex
        request.request_id = rid
        token = request_id_var.set(rid)
        started = time.monotonic()
        try:
            response = self.get_response(request)
        except Exception:
            access_log.exception("unhandled error", extra={"method": request.method, "path": request.path, "status": 500})
            raise
        finally:
            request_id_var.reset(token)
        response["X-Request-ID"] = rid
        if not request.path.startswith(("/health", "/api/v1/health", "/static/")):
            level = logging.WARNING if response.status_code >= 500 else logging.INFO
            access_log.log(level, "request", extra={"method": request.method, "path": request.path, "status": response.status_code,
                                                    "ms": int((time.monotonic() - started) * 1000), "user": getattr(getattr(request, "user", None), "id", None)})
        return response


# ------------------------------------------------------------------ readiness
_cache = {"at": 0.0, "value": None}


def _check_database():
    from django.db import connection

    with connection.cursor() as c:
        c.execute("SELECT 1")
    return "ok"


def _check_redis():
    url = os.getenv("REDIS_URL", "")
    if not url:
        return "not configured"
    import redis

    redis.Redis.from_url(url, socket_connect_timeout=1, socket_timeout=1).ping()  # direct: the cache wrapper would hide an outage
    return "ok"


def _check_mongo():
    from django.conf import settings
    from storage import docstore

    if not settings.MONGODB_URI:
        return "not configured"
    return "ok" if docstore.mongo_ok(force=True) else "down"


def _check_storage():
    from django.conf import settings
    from django.core.files.storage import storages

    if os.getenv("CHAT_FILES_BUCKET"):
        storages["private"].exists("health-probe")
        return "ok"
    root = Path(settings.MEDIA_ROOT)
    root.mkdir(parents=True, exist_ok=True)
    probe = root / f".probe-{uuid.uuid4().hex}"
    probe.write_text("ok")
    probe.unlink()
    free = shutil.disk_usage(root)
    return "ok" if free.free / free.total > 0.10 else "low disk space"


def _check_ai():
    from ai import services

    chain = services._chain()
    cooling = [n for n, _ in chain if services._state.get(n, {}).get("until", 0) > time.time()]
    return "ok" if len(cooling) < len(chain) else "all providers cooling down"


def _check_backup():
    from django.conf import settings

    root = Path(os.getenv("BACKUP_DIR", "") or Path(settings.BASE_DIR).parent / "backups")
    stamps = sorted(root.glob("studify-*/manifest.json")) if root.is_dir() else []
    if not stamps:
        return "no backup found"
    age = (time.time() - stamps[-1].stat().st_mtime) / 3600
    return "ok" if age <= float(os.getenv("BACKUP_MAX_AGE_HOURS", "48") or 48) else f"newest backup is {int(age)} hours old"


CRITICAL = ("database",)


def readiness(use_cache: bool = True) -> dict:
    if use_cache and _cache["value"] and time.time() - _cache["at"] < 10:
        return _cache["value"]
    checks = {"database": _check_database, "redis": _check_redis, "mongodb": _check_mongo, "storage": _check_storage, "ai": _check_ai, "backup": _check_backup}
    result = {}
    for name, fn in checks.items():
        try:
            result[name] = fn()
        except Exception:  # noqa: BLE001 - details go to the log, never to an anonymous caller
            logging.getLogger("studify").warning("readiness check %s failed", name, exc_info=True)
            result[name] = "down"
    bad = {k: v for k, v in result.items() if v not in ("ok", "not configured")}
    status = "down" if any(k in CRITICAL for k in bad) else ("degraded" if bad else "ok")
    value = {"status": status, "checks": result}
    _cache.update(at=time.time(), value=value)
    return value
