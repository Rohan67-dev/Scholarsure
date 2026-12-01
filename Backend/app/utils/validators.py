"""Input validation and normalization helpers."""

import re


PHONE_RE = re.compile(r"^\+?[0-9]{10,15}$")


def normalize_email(email: str) -> str:
    """Normalize email address by trimming whitespace and lowercasing."""
    return email.strip().lower()


def normalize_phone(phone: str | None) -> str | None:
    """Strip spaces/hyphens from phone number and return None if blank."""
    if phone is None:
        return None
    cleaned = re.sub(r"[\s\-()]", "", phone.strip())
    return cleaned or None


def is_valid_phone(phone: str | None) -> bool:
    """Validate optional phone number format."""
    if phone is None:
        return True
    return bool(PHONE_RE.match(phone))

