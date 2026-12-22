"""Any OpenAI-compatible chat endpoint.

 - Keyless free default: Pollinations (no signup).
 - Your own free key: Groq, OpenRouter (free models), Mistral, etc. via AI_COMPAT_URL / AI_COMPAT_KEY / AI_COMPAT_MODEL.
"""
import base64
import os

import requests

from .base import AIProvider, ProviderAuthError, ProviderError


class RateLimited(ProviderError):
    """HTTP 429: this key is out of quota for now, another key of the same service may still work."""


class OpenAICompatProvider(AIProvider):
    def __init__(self, name: str, url: str, key: str, model: str, timeout: int = 25, vision_model: str = "", max_tokens: int = 0):
        self.name, self.url, self.key, self.model, self.timeout = name, url, key, model, timeout
        self.vision_model, self.max_tokens = vision_model, max_tokens
        # One key, or several separated by commas (GROQ_API_KEY=key1,key2). Keys take turns; a key that is rate limited or rejected is skipped.
        self.keys = [k.strip() for k in key.split(",") if k.strip()] or [""]
        self._dead: set[str] = set()
        self._turn = 0

    @property
    def supports_image(self) -> bool:
        """Photo questions only go to providers that were told which model can read images."""
        return bool(self.vision_model)

    def _post(self, content, model: str = "") -> str:
        usable = [k for k in self.keys if k not in self._dead]
        if not usable:
            raise ProviderAuthError(f"{self.name} rejected every key.")
        start = self._turn % len(usable)
        self._turn += 1
        last: ProviderError | None = None
        for key in usable[start:] + usable[:start]:
            try:
                return self._post_one(key, content, model)
            except ProviderAuthError as exc:
                self._dead.add(key)  # a revoked key is never tried again until the server restarts
                last = exc
            except RateLimited as exc:
                last = exc
        raise last  # every key failed: the normal failover moves on to the next service

    def _post_one(self, key: str, content, model: str = "") -> str:
        headers = {"Content-Type": "application/json"}
        if key:
            headers["Authorization"] = f"Bearer {key}"
        try:
            body = {"model": model or self.model, "messages": [{"role": "user", "content": content}], "temperature": 0.4}
            if self.max_tokens:
                body["max_tokens"] = self.max_tokens  # without it some hosts cut long answers (and JSON tools) in the middle
            r = requests.post(self.url, headers=headers, timeout=self.timeout, json=body)
        except requests.RequestException as exc:
            raise ProviderError(f"{self.name} unreachable: {exc}") from exc
        if r.status_code in (401, 403):
            raise ProviderAuthError(f"{self.name} rejected the key (HTTP {r.status_code}).")
        if r.status_code == 429:
            raise RateLimited(f"{self.name} is rate limited (HTTP 429).", cooldown=60)
        if not r.ok:
            raise ProviderError(f"{self.name} answered HTTP {r.status_code}.")
        try:
            payload = r.json()
            text = payload["choices"][0]["message"]["content"]
            used = payload.get("usage") or {}
            if used.get("prompt_tokens") is not None or used.get("completion_tokens") is not None:
                from ai import usage as ai_usage

                ai_usage.note(used.get("prompt_tokens"), used.get("completion_tokens"))
        except (KeyError, IndexError, ValueError) as exc:
            raise ProviderError(f"{self.name} sent an unexpected reply.") from exc
        if not isinstance(text, str) or not text.strip():
            raise ProviderError(f"{self.name} returned an empty answer.")
        return text.strip()

    def generate(self, prompt: str, previous_interaction_id: str = "") -> tuple[str, str]:
        return self._post(prompt), ""

    def generate_with_image(self, prompt: str, image: bytes, mime_type: str) -> str:
        data_url = f"data:{mime_type};base64,{base64.b64encode(image).decode()}"
        return self._post([{"type": "text", "text": prompt}, {"type": "image_url", "image_url": {"url": data_url}}], model=self.vision_model or self.model)


def endpoint(url: str) -> str:
    """Accept either a base URL (https://api.groq.com/openai/v1) or the full endpoint (.../chat/completions)."""
    url = url.strip().rstrip("/")
    return url if url.endswith("/chat/completions") else url + "/chat/completions"


def compat_timeout() -> int:
    """Seconds to wait for ONE answer. Hosts send the whole answer at once, so a long one needs time; the hedge
    (AI_HEDGE_SECONDS) starts a backup in parallel long before this runs out, so students never wait for it."""
    try:
        return max(5, int(float(os.getenv("AI_COMPAT_TIMEOUT_SECONDS", "30"))))
    except ValueError:
        return 30


def max_tokens() -> int:
    try:
        return max(0, int(float(os.getenv("AI_MAX_TOKENS", "2048"))))
    except ValueError:
        return 2048


# Free-tier providers that speak the OpenAI chat format. Each turns on by itself when its key is set in the environment
# (<PREFIX>_API_KEY, optional <PREFIX>_API_URL / <PREFIX>_MODEL), so adding a backup is one environment variable.
KNOWN = (
    ("NVIDIA", "nvidia", "https://integrate.api.nvidia.com/v1/chat/completions", "meta/llama-3.3-70b-instruct"),
    ("GROQ", "groq", "https://api.groq.com/openai/v1/chat/completions", "llama-3.3-70b-versatile"),
    ("CEREBRAS", "cerebras", "https://api.cerebras.ai/v1/chat/completions", "llama-3.3-70b"),
    ("OPENROUTER", "openrouter", "https://openrouter.ai/api/v1/chat/completions", "openrouter/free"),
)
# Services whose default model also reads photos. For the others, set <PREFIX>_VISION_MODEL to a vision model to enable photo doubts.
DEFAULT_VISION = {"openrouter": "openrouter/free"}


def named_from_env() -> dict:
    """name -> provider for every known service whose API key is set."""
    found = {}
    for prefix, name, url, model in KNOWN:
        key = os.getenv(f"{prefix}_API_KEY", "").strip()
        if key:
            found[name] = OpenAICompatProvider(
                name, endpoint(os.getenv(f"{prefix}_API_URL", "").strip() or url), key,
                os.getenv(f"{prefix}_MODEL", "").strip() or model, timeout=compat_timeout(),
                vision_model=os.getenv(f"{prefix}_VISION_MODEL", "").strip() or (model if name == "openrouter" else ""),
                max_tokens=max_tokens(),
            )
    return found


def compat_from_env():
    """The generic slot: any other OpenAI-style service (or a router in front of several)."""
    url, key = os.getenv("AI_COMPAT_URL", "").strip(), os.getenv("AI_COMPAT_KEY", "").strip()
    if url and key:
        return OpenAICompatProvider(
            "compat", endpoint(url), key, (compat_model := os.getenv("AI_COMPAT_MODEL", "llama-3.3-70b-versatile").strip()), timeout=compat_timeout(),
            vision_model=os.getenv("AI_COMPAT_VISION_MODEL", "").strip() or compat_model, max_tokens=max_tokens(),
        )
    return None


def free_keyless():
    return OpenAICompatProvider(
        "pollinations", os.getenv("AI_FREE_URL", "https://text.pollinations.ai/openai").strip(), "",
        os.getenv("AI_FREE_MODEL", "openai").strip(), vision_model=os.getenv("AI_FREE_MODEL", "openai").strip(),
    )
