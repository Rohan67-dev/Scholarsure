"""Structured, security-conscious logging with request ID tracking and redaction."""

import contextvars
import json
import logging
import re
from datetime import datetime, timezone
from typing import Any


request_id_ctx: contextvars.ContextVar[str | None] = contextvars.ContextVar("request_id", default=None)

_REDACTION_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    # Bearer tokens / JWT-like strings
    (re.compile(r"Bearer\s+[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+", re.IGNORECASE), "Bearer [REDACTED_JWT]"),
    (re.compile(r"\beyJ[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\.[A-Za-z0-9\-_]+\b"), "[REDACTED_JWT]"),
    # 12-digit Aadhaar patterns (with or without spaces/hyphens)
    (re.compile(r"\b\d{4}[\s\-]?\d{4}[\s\-]?\d{4}\b"), "[REDACTED_AADHAAR]"),
    # Password/OTP/secret assignments in log text
    (re.compile(r"(password|otp|secret|token)\s*[:=]\s*['\"]?[^\s,'\"]+", re.IGNORECASE), r"\1=[REDACTED]"),
]


def sanitize_log_text(text: str) -> str:
    """Redact sensitive patterns from log messages."""
    cleaned = text
    for pattern, replacement in _REDACTION_PATTERNS:
        cleaned = pattern.sub(replacement, cleaned)
    return cleaned


class SensitiveDataFilter(logging.Filter):
    """Filter that scrubs sensitive fields from log records."""

    def filter(self, record: logging.LogRecord) -> bool:
        if isinstance(record.msg, str):
            record.msg = sanitize_log_text(record.msg)
        if record.args:
            if isinstance(record.args, tuple):
                record.args = tuple(
                    sanitize_log_text(arg) if isinstance(arg, str) else arg
                    for arg in record.args
                )
            elif isinstance(record.args, dict):
                record.args = {
                    k: sanitize_log_text(v) if isinstance(v, str) else v
                    for k, v in record.args.items()
                }
        return True


class StructuredFormatter(logging.Formatter):
    """JSON structured log formatter."""

    def format(self, record: logging.LogRecord) -> str:
        payload: dict[str, Any] = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
        }
        req_id = request_id_ctx.get()
        if req_id:
            payload["request_id"] = req_id
        for attr in ("method", "path", "status_code", "duration_ms", "user_id"):
            val = getattr(record, attr, None)
            if val is not None:
                payload[attr] = val
        if record.exc_info and not record.exc_text:
            payload["exception"] = self.formatException(record.exc_info)
        return json.dumps(payload, default=str)


def configure_logging(level: str = "INFO") -> None:
    """Configure root logger with structured formatting and redaction."""
    root = logging.getLogger()
    root.setLevel(getattr(logging, level.upper(), logging.INFO))
    root.handlers.clear()

    handler = logging.StreamHandler()
    handler.setFormatter(StructuredFormatter())
    handler.addFilter(SensitiveDataFilter())
    root.addHandler(handler)

    # Keep third-party loggers clean
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("sqlalchemy.engine").setLevel(logging.WARNING)


def get_logger(name: str) -> logging.Logger:
    """Return a named application logger."""
    return logging.getLogger(name)

