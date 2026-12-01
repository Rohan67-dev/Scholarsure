"""Custom application exceptions and structured error helpers."""

from typing import Any


class ErrorDetail:
    """Single structured error item matching the API contract."""

    def __init__(self, code: str, message: str, field: str | None = None) -> None:
        self.code = code
        self.message = message
        self.field = field

    def to_dict(self) -> dict[str, Any]:
        return {
            "field": self.field,
            "code": self.code,
            "message": self.message,
        }


class AppException(Exception):
    """Base domain exception converted into standardized HTTP error envelopes."""

    def __init__(
        self,
        message: str,
        status_code: int = 400,
        code: str = "BAD_REQUEST",
        field: str | None = None,
        errors: list[dict[str, Any]] | None = None,
    ) -> None:
        super().__init__(message)
        self.message = message
        self.status_code = status_code
        self.code = code
        self.field = field
        self.errors = errors if errors is not None else [
            ErrorDetail(code=code, message=message, field=field).to_dict()
        ]


class AuthenticationError(AppException):
    def __init__(self, message: str = "Authentication required", code: str = "UNAUTHORIZED") -> None:
        super().__init__(message=message, status_code=401, code=code)


class PermissionDeniedError(AppException):
    def __init__(
        self,
        message: str = "You do not have permission to access this resource",
        code: str = "FORBIDDEN",
    ) -> None:
        super().__init__(message=message, status_code=403, code=code)


class NotFoundError(AppException):
    def __init__(self, message: str = "Resource not found", code: str = "NOT_FOUND") -> None:
        super().__init__(message=message, status_code=404, code=code)


class ConflictError(AppException):
    def __init__(
        self,
        message: str = "Resource conflict",
        code: str = "CONFLICT",
        field: str | None = None,
    ) -> None:
        super().__init__(message=message, status_code=409, code=code, field=field)


class ValidationAppError(AppException):
    def __init__(
        self,
        message: str = "Validation failed",
        code: str = "VALIDATION_ERROR",
        field: str | None = None,
        errors: list[dict[str, Any]] | None = None,
    ) -> None:
        super().__init__(message=message, status_code=422, code=code, field=field, errors=errors)


class PayloadTooLargeError(AppException):
    def __init__(self, message: str = "Uploaded file exceeds maximum allowed size") -> None:
        super().__init__(message=message, status_code=413, code="FILE_TOO_LARGE", field="file")


class UnsupportedMediaError(AppException):
    def __init__(self, message: str = "Unsupported file type") -> None:
        super().__init__(message=message, status_code=415, code="UNSUPPORTED_MEDIA_TYPE", field="file")


class RateLimitError(AppException):
    def __init__(self, message: str = "Too many requests. Please try again later.") -> None:
        super().__init__(message=message, status_code=429, code="RATE_LIMITED")

