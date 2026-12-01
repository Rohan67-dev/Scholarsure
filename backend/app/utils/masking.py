"""Masking helpers for sensitive personal and financial identifiers."""

import re
from typing import Any


AADHAAR_DIGITS_RE = re.compile(r"\b(\d{4})[\s\-]?(\d{4})[\s\-]?(\d{4})\b")
BANK_ACCT_RE = re.compile(r"\b(\d{5,14})(\d{4})\b")
PAN_RE = re.compile(r"\b([A-Z]{5})(\d{4})([A-Z])\b", re.IGNORECASE)


def mask_aadhaar(value: str | None) -> str | None:
    """Mask Aadhaar number keeping only the last 4 digits (idempotent)."""
    if not value:
        return value
    cleaned = value.strip()
    if re.fullmatch(r"XXXX-XXXX-(?:\d{4}|XXXX)", cleaned):
        return cleaned
    digits = re.sub(r"\D", "", cleaned)
    if len(digits) == 12:
        return f"XXXX-XXXX-{digits[-4:]}"
    return "XXXX-XXXX-XXXX"


def mask_bank_account(value: str | None) -> str | None:
    """Mask bank account number keeping only the last 4 digits (idempotent)."""
    if not value:
        return value
    cleaned = re.sub(r"\s+", "", value)
    if re.fullmatch(r"X+(?:\d{4})?", cleaned):
        return cleaned
    if len(cleaned) <= 4:
        return "XXXX"
    return "X" * (len(cleaned) - 4) + cleaned[-4:]


def mask_pan(value: str | None) -> str | None:
    """Mask PAN keeping last 4 characters (idempotent)."""
    if not value:
        return value
    cleaned = value.strip().upper()
    if re.fullmatch(r"XXXXX\d{4}X|X{10}", cleaned):
        return cleaned
    if len(cleaned) == 10:
        return f"XXXXX{cleaned[5:9]}X"
    return "XXXXXXXXXX"


def mask_sensitive_text(text: str) -> str:
    """Mask Aadhaar, PAN, and long numeric sequences inside free text."""
    masked = AADHAAR_DIGITS_RE.sub(r"XXXX-XXXX-\3", text)
    masked = PAN_RE.sub(r"XXXXX\2X", masked)
    return masked


SENSITIVE_FIELD_MASKERS = {
    "aadhaar_number": mask_aadhaar,
    "aadhaar": mask_aadhaar,
    "bank_account_number": mask_bank_account,
    "account_number": mask_bank_account,
    "pan_number": mask_pan,
}


def mask_extracted_fields(data: dict[str, Any] | None) -> dict[str, Any] | None:
    """Return a copy of extracted_data with sensitive identifiers masked."""
    if not data:
        return data
    result = dict(data)
    fields = result.get("fields")
    if isinstance(fields, dict):
        masked_fields = {}
        for key, item in fields.items():
            if isinstance(item, dict) and "value" in item:
                new_item = dict(item)
                masker = SENSITIVE_FIELD_MASKERS.get(key)
                if masker and isinstance(new_item["value"], str):
                    new_item["value"] = masker(new_item["value"])
                masked_fields[key] = new_item
            else:
                masker = SENSITIVE_FIELD_MASKERS.get(key)
                masked_fields[key] = masker(str(item)) if masker and item else item
        result["fields"] = masked_fields

    if isinstance(result.get("raw_text_preview"), str):
        result["raw_text_preview"] = mask_sensitive_text(result["raw_text_preview"])
    return result

