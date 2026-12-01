"""Optional AI enhancement provider abstraction (functions fully in AI_PROVIDER=none mode)."""

from abc import ABC, abstractmethod
from typing import Any

import httpx

from app.core.config import get_settings
from app.core.logging import get_logger


logger = get_logger(__name__)


class AIProvider(ABC):
    """Abstract interface for optional AI explanations and document assistance."""

    @abstractmethod
    def explain_issue(self, issue_title: str, issue_description: str) -> str | None:
        """Return a simplified student-friendly explanation, or None if disabled/unavailable."""


class NullAIProvider(AIProvider):
    """Default no-op provider when AI_PROVIDER=none."""

    def explain_issue(self, issue_title: str, issue_description: str) -> str | None:
        return None


class OpenAICompatibleAIProvider(AIProvider):
    """Optional OpenAI-compatible HTTP provider with strict timeouts and safe fallback."""

    def __init__(self, api_key: str, base_url: str, model: str, timeout_seconds: int) -> None:
        self.api_key = api_key
        self.base_url = base_url.rstrip("/")
        self.model = model
        self.timeout_seconds = timeout_seconds

    def explain_issue(self, issue_title: str, issue_description: str) -> str | None:
        if not self.api_key or not self.base_url or not self.model:
            return None
        payload: dict[str, Any] = {
            "model": self.model,
            "messages": [
                {
                    "role": "system",
                    "content": (
                        "You help Maharashtra students understand document verification issues clearly. "
                        "Never claim official government verification or scholarship approval."
                    ),
                },
                {
                    "role": "user",
                    "content": f"Explain briefly in plain language: {issue_title}. Details: {issue_description}",
                },
            ],
            "max_tokens": 120,
            "temperature": 0.2,
        }
        try:
            with httpx.Client(timeout=self.timeout_seconds) as client:
                resp = client.post(
                    f"{self.base_url}/chat/completions",
                    headers={"Authorization": f"Bearer {self.api_key}"},
                    json=payload,
                )
                resp.raise_for_status()
                body = resp.json()
                choices = body.get("choices") or []
                if choices and isinstance(choices[0], dict):
                    content = (choices[0].get("message") or {}).get("content")
                    if isinstance(content, str) and content.strip():
                        return content.strip()[:500]
        except Exception as exc:
            logger.warning("Optional AI provider call skipped due to error: %s", type(exc).__name__)
        return None


def get_ai_provider() -> AIProvider:
    settings = get_settings()
    if settings.AI_PROVIDER == "openai_compatible" and settings.AI_API_KEY and settings.AI_BASE_URL:
        return OpenAICompatibleAIProvider(
            api_key=settings.AI_API_KEY,
            base_url=settings.AI_BASE_URL,
            model=settings.AI_MODEL or "gpt-4o-mini",
            timeout_seconds=settings.AI_TIMEOUT_SECONDS,
        )
    return NullAIProvider()

