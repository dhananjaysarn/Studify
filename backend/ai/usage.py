"""Token, cost and quota tracking for AI calls.

 - Providers report real token counts through note(); when they do not, the count is estimated (about 4 characters per token) and flagged.
 - Prices are optional: AI_PRICE_<PROVIDER>_IN / AI_PRICE_<PROVIDER>_OUT are US dollars per 1 million tokens (free tiers cost 0).
 - AI_DAILY_TOKEN_QUOTA (default 200000, 0 = off) caps one student per day; AI_DAILY_TOKEN_QUOTA_ALL caps the whole site (default 0 = off).
"""
import logging
import os
import threading
from contextvars import ContextVar
from datetime import timedelta
from decimal import Decimal

from django.db.models import Count, Sum
from django.utils import timezone

log = logging.getLogger(__name__)

_current_user: ContextVar = ContextVar("ai_current_user", default=None)
_local = threading.local()


class QuotaExceeded(Exception):
    pass


def bind(user) -> None:
    _current_user.set(getattr(user, "id", None))


def current_user_id():
    return _current_user.get()


def note(prompt_tokens, completion_tokens) -> None:
    """Called by a provider, in its own thread, right after a reply that carried real token counts."""
    try:
        _local.usage = (max(0, int(prompt_tokens or 0)), max(0, int(completion_tokens or 0)))
    except (TypeError, ValueError):
        _local.usage = None


def take():
    value, _local.usage = getattr(_local, "usage", None), None
    return value


def estimate_tokens(text) -> int:
    return max(1, len(str(text or "")) // 4)


def _int_env(name: str, default: int) -> int:
    try:
        return max(0, int(float(os.getenv(name, default))))
    except ValueError:
        return default


def price(provider: str, direction: str) -> Decimal:
    try:
        return Decimal(os.getenv(f"AI_PRICE_{provider.upper().replace(':', '_')}_{direction}", "0") or 0)
    except Exception:  # noqa: BLE001 - a typo in a price must never break answers
        return Decimal(0)


def record(user_id, provider, model, prompt, answer, usage, latency_ms) -> None:
    """Never raises: tracking must not stop a student from getting an answer."""
    try:
        from .models import AIUsage

        estimated = not usage
        p_tok, c_tok = usage if usage else (estimate_tokens(prompt), estimate_tokens(answer))
        name = provider.split(":")[0]
        cost = (Decimal(p_tok) * price(name, "IN") + Decimal(c_tok) * price(name, "OUT")) / Decimal(1_000_000)
        AIUsage.objects.create(student_id=user_id, provider=name[:40], model=str(model or "")[:80], prompt_tokens=p_tok,
                               completion_tokens=c_tok, estimated=estimated, cost_usd=cost.quantize(Decimal("0.000001")), latency_ms=min(latency_ms, 4_000_000))
    except Exception:  # noqa: BLE001
        log.warning("Could not record AI usage", exc_info=True)


def used_today(user_id=None) -> int:
    from .models import AIUsage

    qs = AIUsage.objects.filter(created_at__gte=timezone.now() - timedelta(days=1))
    if user_id is not None:
        qs = qs.filter(student_id=user_id)
    agg = qs.aggregate(p=Sum("prompt_tokens"), c=Sum("completion_tokens"))
    return int(agg["p"] or 0) + int(agg["c"] or 0)


def check_quota(user) -> None:
    per_user, site = _int_env("AI_DAILY_TOKEN_QUOTA", 200000), _int_env("AI_DAILY_TOKEN_QUOTA_ALL", 0)
    if per_user and used_today(user.id) >= per_user:
        raise QuotaExceeded("You have used today's AI allowance. It refills gradually over the next 24 hours.")
    if site and used_today() >= site:
        raise QuotaExceeded("The AI service has reached its daily limit. Please try again later.")


def summary(user_id=None, days: int = 30) -> dict:
    from .models import AIUsage

    qs = AIUsage.objects.filter(created_at__gte=timezone.now() - timedelta(days=days))
    if user_id is not None:
        qs = qs.filter(student_id=user_id)
    total = qs.aggregate(p=Sum("prompt_tokens"), c=Sum("completion_tokens"), cost=Sum("cost_usd"))
    by = qs.values("provider").annotate(calls=Count("id"), tokens=Sum("prompt_tokens") + Sum("completion_tokens"), cost=Sum("cost_usd")).order_by("-tokens")
    return {"days": days, "calls": qs.count(), "prompt_tokens": int(total["p"] or 0), "completion_tokens": int(total["c"] or 0),
            "cost_usd": float(total["cost"] or 0), "today_tokens": used_today(user_id),
            "daily_quota": _int_env("AI_DAILY_TOKEN_QUOTA", 200000),
            "by_provider": [{"provider": r["provider"], "calls": r["calls"], "tokens": int(r["tokens"] or 0), "cost_usd": float(r["cost"] or 0)} for r in by]}
