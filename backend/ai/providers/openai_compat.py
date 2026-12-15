"""Any OpenAI-compatible chat endpoint.

 - Keyless free default: Pollinations (no signup).
 - Your own free key: Groq, OpenRouter (free models), Mistral, etc. via AI_COMPAT_URL / AI_COMPAT_KEY / AI_COMPAT_MODEL.
"""
import base64
import os

import requests

from .base import AIProvider, ProviderAuthError, ProviderError


class OpenAICompatProvider(AIProvider):
    def __init__(self, name: str, url: str, key: str, model: str, timeout: int = 25):
        self.name, self.url, self.key, self.model, self.timeout = name, url, key, model, timeout

    def _post(self, content) -> str:
        headers = {"Content-Type": "application/json"}
        if self.key:
            headers["Authorization"] = f"Bearer {self.key}"
        try:
            r = requests.post(
                self.url, headers=headers, timeout=self.timeout,
                json={"model": self.model, "messages": [{"role": "user", "content": content}], "temperature": 0.4},
            )
        except requests.RequestException as exc:
            raise ProviderError(f"{self.name} unreachable: {exc}") from exc
        if r.status_code in (401, 403):
            raise ProviderAuthError(f"{self.name} rejected the key (HTTP {r.status_code}).")
        if r.status_code == 429:
            raise ProviderError(f"{self.name} is rate limited (HTTP 429).", cooldown=60)
        if not r.ok:
            raise ProviderError(f"{self.name} answered HTTP {r.status_code}.")
        try:
            text = r.json()["choices"][0]["message"]["content"]
        except (KeyError, IndexError, ValueError) as exc:
            raise ProviderError(f"{self.name} sent an unexpected reply.") from exc
        if not isinstance(text, str) or not text.strip():
            raise ProviderError(f"{self.name} returned an empty answer.")
        return text.strip()

    def generate(self, prompt: str, previous_interaction_id: str = "") -> tuple[str, str]:
        return self._post(prompt), ""

    def generate_with_image(self, prompt: str, image: bytes, mime_type: str) -> str:
        data_url = f"data:{mime_type};base64,{base64.b64encode(image).decode()}"
        return self._post([{"type": "text", "text": prompt}, {"type": "image_url", "image_url": {"url": data_url}}])


def compat_from_env():
    url, key = os.getenv("AI_COMPAT_URL", "").strip(), os.getenv("AI_COMPAT_KEY", "").strip()
    if url and key:
        return OpenAICompatProvider("compat", url, key, os.getenv("AI_COMPAT_MODEL", "llama-3.3-70b-versatile").strip())
    return None


def free_keyless():
    return OpenAICompatProvider(
        "pollinations", os.getenv("AI_FREE_URL", "https://text.pollinations.ai/openai").strip(), "",
        os.getenv("AI_FREE_MODEL", "openai").strip(),
    )
