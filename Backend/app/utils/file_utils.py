"""File validation, magic-byte inspection, and safe hashing utilities."""

import hashlib
from pathlib import Path

from app.core.constants import ALLOWED_EXTENSIONS, ALLOWED_MIME_TYPES
from app.core.exceptions import UnsupportedMediaError


def sanitize_original_filename(filename: str | None) -> str:
    """Strip directory components and unsafe characters from an uploaded filename."""
    if not filename:
        return "document"
    name = Path(filename).name
    safe = "".join(ch if ch.isalnum() or ch in {".", "_", "-", " "} else "_" for ch in name).strip()
    return safe[:200] or "document"


def compute_sha256(data: bytes) -> str:
    """Return SHA-256 hex digest of raw file bytes."""
    return hashlib.sha256(data).hexdigest()


def detect_file_type_from_signature(data: bytes) -> tuple[str, str]:
    """Detect actual file type from magic bytes. Raises UnsupportedMediaError if unknown."""
    if data.startswith(b"%PDF-"):
        return "application/pdf", ".pdf"
    if data.startswith(b"\xff\xd8\xff"):
        return "image/jpeg", ".jpg"
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return "image/png", ".png"
    raise UnsupportedMediaError(
        "File content does not match a supported PDF, JPEG, or PNG signature."
    )


def validate_upload_file(
    filename: str | None,
    declared_content_type: str | None,
    data: bytes,
) -> tuple[str, str, str]:
    """Validate extension, declared MIME type, and actual magic bytes.

    Returns (sanitized_filename, canonical_mime_type, canonical_extension).
    """
    safe_name = sanitize_original_filename(filename)
    ext = Path(safe_name).suffix.lower()
    if ext and ext not in ALLOWED_EXTENSIONS:
        raise UnsupportedMediaError(
            f"File extension '{ext}' is not supported. Allowed types: PDF, JPG, JPEG, PNG."
        )

    if declared_content_type:
        declared = declared_content_type.split(";")[0].strip().lower()
        if declared not in ALLOWED_MIME_TYPES and declared != "application/octet-stream":
            raise UnsupportedMediaError(
                f"MIME type '{declared}' is not supported. Allowed types: PDF, JPEG, PNG."
            )

    detected_mime, canonical_ext = detect_file_type_from_signature(data)
    if ext and ext not in ALLOWED_MIME_TYPES[detected_mime]:
        raise UnsupportedMediaError(
            "File extension does not match the actual file content signature."
        )

    return safe_name, detected_mime, canonical_ext

