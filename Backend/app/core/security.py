"""Cryptographic helpers for passwords, JWT access tokens, refresh tokens, and OTPs."""

import hashlib
import hmac
import re
import secrets
import uuid
from datetime import datetime, timedelta, timezone
from typing import Any

from argon2 import PasswordHasher
from argon2.exceptions import InvalidHashError, VerificationError, VerifyMismatchError
from jose import JWTError, jwt

from app.core.config import get_settings
from app.core.exceptions import AuthenticationError, ValidationAppError


_password_hasher = PasswordHasher(
    time_cost=2,
    memory_cost=65536,
    parallelism=2,
)

PASSWORD_REGEX = re.compile(r"^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,128}$")


def validate_password_strength(password: str) -> None:
    """Enforce password complexity requirements."""
    if not PASSWORD_REGEX.match(password):
        raise ValidationAppError(
            message=(
                "Password must be 8-128 characters long and include at least one uppercase letter, "
                "one lowercase letter, one digit, and one special character."
            ),
            code="WEAK_PASSWORD",
            field="password",
        )


def hash_password(password: str) -> str:
    """Hash a plaintext password using Argon2id."""
    return _password_hasher.hash(password)


def verify_password(plain_password: str, password_hash: str) -> bool:
    """Verify a plaintext password against an Argon2 hash."""
    try:
        return _password_hasher.verify(password_hash, plain_password)
    except (VerifyMismatchError, VerificationError, InvalidHashError):
        return False


def create_access_token(user_id: str, email: str, expires_delta: timedelta | None = None) -> tuple[str, datetime]:
    """Create a signed JWT access token and return (token, expires_at)."""
    settings = get_settings()
    now = datetime.now(timezone.utc)
    expire = now + (expires_delta or timedelta(minutes=settings.JWT_ACCESS_TOKEN_EXPIRE_MINUTES))
    payload: dict[str, Any] = {
        "sub": user_id,
        "email": email,
        "type": "access",
        "jti": str(uuid.uuid4()),
        "iat": int(now.timestamp()),
        "exp": int(expire.timestamp()),
    }
    token = jwt.encode(payload, settings.JWT_SECRET_KEY, algorithm=settings.JWT_ALGORITHM)
    return token, expire


def decode_access_token(token: str) -> dict[str, Any]:
    """Decode and validate a JWT access token."""
    settings = get_settings()
    try:
        payload = jwt.decode(
            token,
            settings.JWT_SECRET_KEY,
            algorithms=[settings.JWT_ALGORITHM],
        )
    except JWTError as exc:
        raise AuthenticationError(
            message="Invalid or expired access token",
            code="INVALID_TOKEN",
        ) from exc

    if payload.get("type") != "access" or not payload.get("sub"):
        raise AuthenticationError(
            message="Invalid token payload",
            code="INVALID_TOKEN",
        )
    return payload


def generate_refresh_token() -> str:
    """Generate a high-entropy opaque refresh token."""
    return secrets.token_urlsafe(48)


def hash_token(raw_token: str) -> str:
    """Return deterministic SHA-256 hex digest of an opaque token."""
    return hashlib.sha256(raw_token.encode("utf-8")).hexdigest()


def generate_otp(length: int = 6) -> str:
    """Generate a cryptographically random numeric OTP."""
    return "".join(str(secrets.randbelow(10)) for _ in range(length))


def hash_otp(user_id: str, purpose: str, otp: str) -> str:
    """Compute keyed HMAC-SHA256 hash of an OTP so raw OTPs are never stored."""
    settings = get_settings()
    message = f"{user_id}:{purpose}:{otp}".encode("utf-8")
    return hmac.new(
        settings.OTP_SECRET_KEY.encode("utf-8"),
        message,
        hashlib.sha256,
    ).hexdigest()


def verify_otp_hash(user_id: str, purpose: str, otp: str, expected_hash: str) -> bool:
    """Constant-time verification of an OTP against its stored HMAC hash."""
    candidate = hash_otp(user_id, purpose, otp)
    return hmac.compare_digest(candidate, expected_hash)

