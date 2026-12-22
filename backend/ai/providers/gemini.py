import os
import time

from .base import AIProvider, ProviderAuthError, ProviderError

# Current stable models (checked Dec 2026). gemini-2.5-flash and older were retired/re-routed by Google;
# set AI_MODEL / AI_FALLBACK_MODELS in the environment when Google ships newer ones.
DEFAULT_MODELS = ("gemini-3.5-flash-lite", "gemini-2.5-flash-lite", "gemini-3.8-flash")


def model_chain() -> list[str]:
    configured = os.getenv("AI_MODEL", "").strip()
    extra = [m.strip() for m in os.getenv("AI_FALLBACK_MODELS", "").split(",")]
    return [m for m in dict.fromkeys([configured, *extra, *DEFAULT_MODELS]) if m]


def timeout_seconds() -> float:
    try:
        return max(5.0, float(os.getenv("AI_TIMEOUT_SECONDS", "25")))
    except ValueError:
        return 25.0


def classify(exc: Exception) -> str:
    """auth | quota | missing-model | timeout | network | error"""
    code = getattr(exc, "code", None) or getattr(exc, "status_code", None)
    text = str(exc).lower()
    if code in (401, 403) or "api key not valid" in text or "api_key_invalid" in text or "unauthenticated" in text:
        return "auth"
    if code == 429 or "resource_exhausted" in text or "quota" in text or "rate limit" in text:
        return "quota"
    if code == 404 or "is not found" in text or "not supported for generatecontent" in text:
        return "missing-model"
    if "timeout" in text or "timed out" in text or "deadline" in text:
        return "timeout"
    if any(w in text for w in ("connecterror", "name or service not known", "connection refused", "connection error", "network is unreachable", "temporary failure in name resolution", "nodename nor servname")):
        return "network"
    return "error"


class GeminiProvider(AIProvider):
    """Google Gemini (free key from https://aistudio.google.com/apikey)."""

    name = "gemini"

    def __init__(self):
        api_key = os.getenv("GEMINI_API_KEY", "").strip()
        if not api_key:
            raise ProviderError("GEMINI_API_KEY is not set.", cooldown=600)
        from google import genai
        from google.genai import types

        # A hung request must fail fast so the next provider can answer inside the web server's time limit.
        self.client = genai.Client(api_key=api_key, http_options=types.HttpOptions(timeout=int(timeout_seconds() * 1000)))
        self.models = model_chain()
        self.last_model = ""

    def _call(self, contents) -> str:
        problems = []
        started = time.time()
        for model in self.models:
            if problems and time.time() - started > 30:  # leave time for the next provider before the web server gives up
                problems.append("time budget used")
                break
            try:
                response = self.client.models.generate_content(model=model, contents=contents)
            except Exception as exc:  # noqa: BLE001 - classified below
                kind = classify(exc)
                if kind == "auth":  # same key for every model: stop now
                    raise ProviderAuthError(f"Gemini rejected the API key ({str(exc)[:120]}). Create a new key at aistudio.google.com/apikey.") from exc
                problems.append(f"{model}: {kind}")
                if kind in ("timeout", "network"):  # the service is slow or unreachable: more models will not help
                    break
                continue
            text = getattr(response, "text", None)
            if isinstance(text, str) and text.strip():
                meta = getattr(response, "usage_metadata", None)
                if meta is not None and getattr(meta, "prompt_token_count", None) is not None:
                    from ai import usage as ai_usage

                    ai_usage.note(meta.prompt_token_count, getattr(meta, "candidates_token_count", 0))
                self.last_model = model
                return text.strip()
            problems.append(f"{model}: empty or blocked answer")
        quota_only = problems and all(p.endswith("quota") for p in problems)
        raise ProviderError("Gemini failed (" + "; ".join(problems) + ")", cooldown=90 if quota_only else 30)

    def generate(self, prompt: str, previous_interaction_id: str = "") -> tuple[str, str]:
        return self._call(prompt), ""

    def generate_with_image(self, prompt: str, image: bytes, mime_type: str) -> str:
        from google.genai import types

        return self._call([types.Part.from_bytes(data=image, mime_type=mime_type), prompt])
