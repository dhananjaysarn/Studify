"""Resilient HTTP for third-party study APIs: timeouts, retries with backoff (honouring Retry-After), a response-size cap,
and a per-source circuit breaker so one failing site can't slow down every search. Secrets in URLs/headers are never logged."""
import logging
import threading
import time

import requests
from django.conf import settings

log = logging.getLogger(__name__)
MAX_BYTES = 2_000_000
BREAKER_FAILS, BREAKER_SECONDS = 3, 120
_state: dict = {}
_lock = threading.Lock()


class SourceDown(Exception):
    """The source could not provide data (network, rate limit, server error, bad payload)."""


def breaker_open(name: str) -> bool:
    with _lock:
        s = _state.get(name)
        return bool(s and s["open_until"] > time.time())


def _record(name: str, ok: bool):
    with _lock:
        s = _state.setdefault(name, {"fails": 0, "open_until": 0.0})
        if ok:
            s["fails"], s["open_until"] = 0, 0.0
        else:
            s["fails"] += 1
            if s["fails"] >= BREAKER_FAILS:
                s["open_until"] = time.time() + BREAKER_SECONDS


def reset_breakers():
    with _lock:
        _state.clear()


def status(name: str) -> str:
    return "paused" if breaker_open(name) else "ok"


def fetch(name, url, params=None, headers=None, as_text=False, empty_on=(), retries=2):
    """GET with resilience. `empty_on`: HTTP statuses that mean "no results" rather than failure (e.g. 404 from a dictionary)."""
    if breaker_open(name):
        raise SourceDown("paused")
    ua = f"Studify/1.0 (student study platform; mailto:{settings.LIBRARY_MAILTO or 'contact@example.org'})"
    last = "unknown"
    for attempt in range(retries + 1):
        try:
            r = requests.get(url, params=params, headers={"User-Agent": ua, **(headers or {})}, timeout=8, stream=True)
            if r.status_code in empty_on:
                _record(name, True)
                return "" if as_text else None
            if r.status_code == 429 or r.status_code >= 500:
                last = f"http {r.status_code}"
                try:
                    wait = min(float(r.headers.get("Retry-After", 0)), 3.0)
                except ValueError:
                    wait = 0
                if attempt < retries:  # no point waiting after the final attempt
                    time.sleep(wait or 0.4 * (2 ** attempt))
                continue
            r.raise_for_status()
            raw = r.raw.read(MAX_BYTES + 1, decode_content=True)
            if len(raw) > MAX_BYTES:
                raise SourceDown("response too large")
            data = raw.decode("utf-8", "replace") if as_text else __import__("json").loads(raw)
            _record(name, True)
            return data
        except SourceDown:
            raise
        except (requests.RequestException, ValueError) as exc:
            last = type(exc).__name__  # class name only: exception text can contain the URL (and an API key)
            if attempt < retries:
                time.sleep(0.3 * (2 ** attempt))
    _record(name, False)
    log.warning("source %s failed: %s", name, last)
    raise SourceDown(last)
