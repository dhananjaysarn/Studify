"""AI entry points. Every configured provider is a backup for the others, and they are tried automatically:

  nvidia / groq / cerebras / openrouter   free keys; each switches on by itself when <NAME>_API_KEY is set
  compat      any other OpenAI-style service or router (AI_COMPAT_URL, AI_COMPAT_KEY, AI_COMPAT_MODEL)
  gemini      GEMINI_API_KEY from https://aistudio.google.com/apikey
  free        Pollinations (no key at all, so the AI features work out of the box)

Order: AI_PROVIDER_ORDER (default "nvidia,groq,cerebras,openrouter,compat,gemini,free"), unavailable ones are skipped.
Speed: the first provider starts right away. If it has not answered after AI_HEDGE_SECONDS (default 2) the next one starts
in parallel (the first answer wins), and if one fails the next starts immediately, so one slow or broken service never
makes students wait. A provider that fails is skipped for a short cooldown (10 minutes if its key is rejected, 30-90
seconds otherwise). Set AI_PROVIDER=<name> to force just one. Run `python manage.py check_ai` to see what works.
"""
import logging
import os
import threading
import time
from concurrent.futures import FIRST_COMPLETED, ThreadPoolExecutor, wait

from . import usage as ai_usage
from .providers.base import ProviderError
from .providers.gemini import GeminiProvider, model_chain
from .providers.openai_compat import KNOWN, compat_from_env, free_keyless, named_from_env

log = logging.getLogger(__name__)

DEFAULT_ORDER = "nvidia,groq,cerebras,openrouter,compat,gemini,free"
ALL_NAMES = tuple(name for _, name, _, _ in KNOWN) + ("compat", "gemini", "free")

_state: dict[str, dict] = {}  # provider name -> {until, error, last_ok, model}
_last_used = {"name": "", "model": ""}
_lock = threading.Lock()


def _hedge_seconds() -> float:
    try:
        return max(0.5, float(os.getenv("AI_HEDGE_SECONDS", "2")))
    except ValueError:
        return 2.0


def _available() -> dict:
    """name -> factory for every provider that is configured right now."""
    found = {name: (lambda p=p: p) for name, p in named_from_env().items()}
    compat = compat_from_env()
    if compat:
        found["compat"] = lambda p=compat: p
    if os.getenv("GEMINI_API_KEY", "").strip():
        found["gemini"] = GeminiProvider
    found["free"] = free_keyless
    return found


def _chain() -> list[tuple[str, object]]:
    choice = os.getenv("AI_PROVIDER", "auto").strip().lower()
    available = _available()
    order = [n.strip().lower() for n in (os.getenv("AI_PROVIDER_ORDER", "") or DEFAULT_ORDER).split(",") if n.strip()]
    order += [n for n in DEFAULT_ORDER.split(",") if n not in order]  # never lose a provider by a typo in the order
    if choice not in ("auto", ""):
        order = [n for n in order if n == choice or n == "free"]  # a forced provider still keeps the keyless safety net
    return [(n, available[n]) for n in order if n in available]


def _key(name: str, method: str) -> str:
    """Health memory is kept per kind of request: a provider with no photo model must not look broken for text questions."""
    return name if method == "generate" else f"{name}:image"


def _fail(name: str, exc: Exception):
    cooldown = getattr(exc, "cooldown", 30)
    if any(f"HTTP {code}" in str(exc) for code in (402, 404, 410)):  # payment needed or model retired: retrying soon cannot help
        cooldown = max(cooldown, 3600)
    with _lock:
        _state.setdefault(name, {}).update(until=time.time() + cooldown, error=str(exc)[:300])
    log.warning("AI provider %s failed: %s", name, exc)


def _ok(name: str, model: str = ""):
    with _lock:
        _state.setdefault(name, {}).update(until=0, error="", last_ok=time.time(), model=model)
        if not name.endswith(":image"):
            _last_used.update(name=name, model=model)


def _attempt(name, make, method, args):
    provider = make()
    started = time.time()
    ai_usage.take()  # forget leftovers of an earlier call on this worker thread
    result = getattr(provider, method)(*args)
    return name, provider, (result, ai_usage.take(), int((time.time() - started) * 1000))


def _can_handle(make, method) -> bool:
    """Photo questions skip providers that cannot read images (they would only fail and then look broken for text too)."""
    if method != "generate_with_image":
        return True
    try:
        return bool(getattr(make(), "supports_image", True))
    except Exception:  # noqa: BLE001
        return False


def _race(candidates, method, args, deadline, errors, user_id=None):
    """Start the first candidate now, the next one when the running ones are slow (hedge) or have failed. First answer wins."""
    hedge = _hedge_seconds()
    pool = ThreadPoolExecutor(max_workers=max(1, len(candidates)), thread_name_prefix="ai")
    running, launched, last_launch = {}, 0, 0.0
    try:
        while True:
            now = time.time()
            if launched < len(candidates) and (not running or now - last_launch >= hedge):
                if launched and now > deadline:
                    errors.extend(f"{n}: skipped (time budget used)" for n, _ in candidates[launched:])
                    launched = len(candidates)
                else:
                    name, make = candidates[launched]
                    launched += 1
                    running[pool.submit(_attempt, name, make, method, args)] = name
                    last_launch = now
            if not running:
                return None
            wait_for = max(0.05, hedge - (time.time() - last_launch)) if launched < len(candidates) else 1.0
            done, _ = wait(list(running), timeout=wait_for, return_when=FIRST_COMPLETED)
            for fut in done:
                name = running.pop(fut)
                try:
                    won, provider, result = fut.result()
                except Exception as exc:  # noqa: BLE001 - fall through to the next provider
                    errors.append(f"{name}: {exc}")
                    _fail(_key(name, method), exc)
                    continue
                model = getattr(provider, "last_model", "") or getattr(provider, "model", "")
                _ok(_key(won, method), model)
                result, used, latency = result
                answer = result[0] if isinstance(result, tuple) else result
                ai_usage.record(user_id, won, model, args[0] if args else "", answer, used, latency)
                return result
            if launched >= len(candidates) and time.time() > deadline:
                errors.extend(f"{n}: no answer in time" for n in running.values())
                return None
    finally:
        pool.shutdown(wait=False)  # slower providers finish in the background; their answers are simply dropped


def _run(method: str, *args, budget: float | None = None):
    chain = [(name, make) for name, make in _providers() if _can_handle(make, method)]  # photo calls skip text-only providers
    errors = []
    deadline = time.time() + (budget or float(os.getenv("AI_TOTAL_BUDGET_SECONDS", "30") or 30))
    for respect_cooldown in (True, False):  # second pass: everything was cooling down, try anyway rather than lock users out
        candidates = []
        for name, make in chain:
            state = _state.get(_key(name, method), {})
            if respect_cooldown and state.get("until", 0) > time.time():
                errors.append(f"{name}: skipped (cooling down after: {state.get('error', 'an error')})")
                continue
            candidates.append((name, make))
        if candidates:
            result = _race(candidates, method, args, deadline, errors, ai_usage.current_user_id())
            if result is not None:
                return result
            break
        errors.clear()
    raise ProviderError("AI service is temporarily unavailable. " + " | ".join(errors)[:400], cooldown=0)


def _providers():
    return _chain()


def generate_ai_response(prompt: str, previous_interaction_id: str = "") -> tuple[str, str]:
    return _run("generate", prompt, previous_interaction_id)


def _usable(chain, limit):
    """Providers that are configured and not cooling down, best first (the keyless one only if nothing else is ready)."""
    now = time.time()
    ready = [(n, m) for n, m in chain if _state.get(n, {}).get("until", 0) <= now]
    keyed = [x for x in ready if x[0] != "free"]
    return (keyed or ready)[:limit]


def generate_verified_response(prompt: str, previous_interaction_id: str = "") -> tuple[str, str]:
    """Verify mode for answers that must be right (exact answers, career advice, facts).
    Several providers answer at the same time, then one reviewer call compares the drafts and writes ONE final answer.
    Never worse than normal mode: if fewer than two drafts arrive or the reviewer fails, the best draft or the normal chain is used."""
    limit = max(2, min(4, int(os.getenv("AI_VERIFY_PROVIDERS", "3") or 3)))
    picks = _usable(_providers(), limit)
    if len(picks) < 2:
        return generate_ai_response(prompt, previous_interaction_id)
    budget = float(os.getenv("AI_VERIFY_SECONDS", "15") or 15)
    pool = ThreadPoolExecutor(max_workers=len(picks), thread_name_prefix="ai-verify")
    user_id = ai_usage.current_user_id()  # read here: worker threads do not inherit it
    futures = {pool.submit(_attempt, name, make, "generate", (prompt, "")): name for name, make in picks}
    drafts = []
    try:
        done, _ = wait(list(futures), timeout=budget)
        for fut in done:
            name = futures[fut]
            try:
                won, provider, result = fut.result()
            except Exception as exc:  # noqa: BLE001 - a failed draft is simply left out
                _fail(name, exc)
                continue
            model = getattr(provider, "last_model", "") or getattr(provider, "model", "")
            _ok(won, model)
            result, used, latency = result
            text = result[0] if isinstance(result, tuple) else result
            ai_usage.record(user_id, won, model, prompt, text, used, latency)  # every draft is a paid call, so every draft is counted
            if str(text).strip():
                drafts.append(str(text).strip())
    finally:
        pool.shutdown(wait=False)
    if not drafts:
        return generate_ai_response(prompt, previous_interaction_id)
    if len(drafts) == 1:
        return drafts[0], ""
    review = (
        "You are the final reviewer. Several assistants answered the same question. Compare the drafts, check facts and maths, "
        "keep what they agree on, and where they disagree decide which is correct (or say clearly that it is uncertain). "
        "Write ONE final answer in the same format and language the question asks for (if it asks for JSON, output only that JSON). Do not mention drafts, assistants or this review.\n\n"
        f"QUESTION:\n{prompt[-6000:]}\n\n" + "\n\n".join(f"DRAFT {i + 1}:\n{d[:5000]}" for i, d in enumerate(drafts))
    )
    try:
        final = _run("generate", review, "", budget=12)
        return (final[0] if isinstance(final, tuple) else final), ""
    except ProviderError:
        return max(drafts, key=len), ""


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
    available = _available()
    active = {name for name, _ in _chain()}
    named = named_from_env()
    compat = compat_from_env()
    models = {name: [p.model] for name, p in named.items()}
    models.update({"compat": [compat.model] if compat else [], "gemini": model_chain(), "free": [free_keyless().model]})
    for name in ALL_NAMES:
        st = _state.get(name, {})
        rows.append({
            "name": name, "configured": name in available, "active": name in active,
            "models": models.get(name, []),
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
