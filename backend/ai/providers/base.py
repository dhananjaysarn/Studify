from typing import Protocol


class ProviderError(ValueError):
    """A provider could not answer. `cooldown` = seconds to skip it before trying again."""

    def __init__(self, message: str, cooldown: int = 30):
        super().__init__(message)
        self.cooldown = cooldown


class ProviderAuthError(ProviderError):
    """The key was rejected. Retrying only wastes time, so the provider is skipped for a while."""

    def __init__(self, message: str, cooldown: int = 600):
        super().__init__(message, cooldown)


class AIProvider(Protocol):
    def generate(self, prompt: str, previous_interaction_id: str = "") -> tuple[str, str]:
        ...
