"""AI entry points. Providers are tried in order until one answers:

  1. Gemini            (free key: GEMINI_API_KEY from https://aistudio.google.com/apikey)
  2. Any OpenAI-style  (free key from Groq / OpenRouter: AI_COMPAT_URL, AI_COMPAT_KEY, AI_COMPAT_MODEL)
  3. Pollinations      (free, no key at all, so the AI features work out of the box)

Set AI_PROVIDER=gemini (or compat / free) to force just one.
A provider that fails is skipped for a short "cooldown" (10 minutes if its key is rejected, 30-90 seconds otherwise)
so a broken key never slows down every request. Run `python manage.py check_ai` to see what works.
"""
import logging
import os
import threading
import time

from .providers.base import ProviderError
from .providers.gemini import GeminiProvider, model_chain
from .providers.openai_compat import compat_from_env, free_keyless

log = logging.getLogger(__name__)

_state: dict[str, dict] = {}  # provider name -> {until, error, last_ok, model}
_last_used = {"name": "", "model": ""}
_lock = threading.Lock()


def _chain() -> list[tuple[str, object]]:
    choice = os.getenv("AI_PROVIDER", "auto").strip().lower()
    chain = []
    if choice in ("auto", "gemini") and os.getenv("GEMINI_API_KEY", "").strip():
        chain.append(("gemini", GeminiProvider))
    if choice in ("auto", "compat"):
        p = compat_from_env()
        if p:
            chain.append(("compat", lambda p=p: p))
    if choice in ("auto", "free", "gemini", "compat"):
        chain.append(("free", free_keyless))
    return chain


def _fail(name: str, exc: Exception):
    cooldown = getattr(exc, "cooldown", 30)
    with _lock:
        _state.setdefault(name, {}).update(until=time.time() + cooldown, error=str(exc)[:300])
    log.warning("AI provider %s failed: %s", name, exc)


def _ok(name: str, model: str = ""):
    with _lock:
        _state.setdefault(name, {}).update(until=0, error="", last_ok=time.time(), model=model)
        _last_used.update(name=name, model=model)


def _run(method: str, *args):
    chain = _providers()
    errors = []
    deadline = time.time() + float(os.getenv("AI_TOTAL_BUDGET_SECONDS", "45") or 45)
    for respect_cooldown in (True, False):  # second pass: everything was cooling down, try anyway rather than lock users out
        attempted = False
        for name, make in chain:
            if respect_cooldown and _state.get(name, {}).get("until", 0) > time.time():
                errors.append(f"{name}: skipped (cooling down after: {_state[name].get('error', 'an error')})")
                continue
            if attempted and time.time() > deadline:
                errors.append(f"{name}: skipped (time budget used)")
                continue
            attempted = True
            try:
                provider = make()
                result = getattr(provider, method)(*args)
            except Exception as exc:  # noqa: BLE001 - fall through to the next provider
                errors.append(f"{name}: {exc}")
                _fail(name, exc)
                continue
            _ok(name, getattr(provider, "last_model", "") or getattr(provider, "model", ""))
            return result
        if attempted:
            break
        errors.clear()
    raise ProviderError("AI service is temporarily unavailable. " + " | ".join(errors)[:400], cooldown=0)


def _providers():
    return _chain()


def generate_ai_response(prompt: str, previous_interaction_id: str = "") -> tuple[str, str]:
    return _run("generate", prompt, previous_interaction_id)


def generate_ai_response_with_image(prompt: str, image: bytes, mime_type: str) -> str:
    return _run("generate_with_image", prompt, image, mime_type)


# ---------------------------------------------------------------- diagnostics
HINTS = {
    "auth": "The key was rejected. Create a fresh free key at https://aistudio.google.com/apikey and set GEMINI_API_KEY.",
    "quota": "Free quota used up for now. Wait a minute, or add AI_COMPAT_URL/AI_COMPAT_KEY (Groq or OpenRouter free keys) as a second option.",
    "network": "The server could not reach the AI service. Check the host's internet access / firewall.",
}


def describe_providers() -> list[dict]:
    """Configuration + health memory of every provider. Never makes a network call."""
    now = time.time()
    rows = []
    choice = os.getenv("AI_PROVIDER", "auto").strip().lower()
    compat = compat_from_env()
    configured = {"gemini": bool(os.getenv("GEMINI_API_KEY", "").strip()), "compat": compat is not None, "free": True}
    models = {"gemini": model_chain(), "compat": [compat.model] if compat else [], "free": [free_keyless().model]}
    active = {name for name, _ in _chain()}
    for name in ("gemini", "compat", "free"):
        st = _state.get(name, {})
        rows.append({
            "name": name, "configured": configured[name], "active": name in active, "models": models[name],
            "cooldown_seconds": max(0, int(st.get("until", 0) - now)), "last_error": st.get("error", ""),
            "last_ok_seconds_ago": int(now - st["last_ok"]) if st.get("last_ok") else None,
        })
    return rows


def check_each_provider() -> list[dict]:
    """Calls every active provider ONCE on its own (used by `manage.py check_ai`). Returns one result row each."""
    results = []
    for name, make in _chain():
        started = time.time()
        try:
            provider = make()
            reply, _ = provider.generate("Reply with the single word: OK")
            results.append({"name": name, "ok": True, "seconds": round(time.time() - started, 1), "reply": reply[:40], "model": getattr(provider, "last_model", "") or getattr(provider, "model", "")})
        except Exception as exc:  # noqa: BLE001
            text = str(exc)
            kind = "auth" if "rejected" in text.lower() or "not set" in text.lower() else "quota" if "quota" in text.lower() or "429" in text else "network" if any(w in text.lower() for w in ("unreachable", "timeout", "network")) else ""
            results.append({"name": name, "ok": False, "seconds": round(time.time() - started, 1), "error": text[:300], "hint": HINTS.get(kind, "")})
    return results
