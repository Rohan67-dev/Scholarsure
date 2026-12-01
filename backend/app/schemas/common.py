"""Standardized API response envelope and pagination schemas."""

from typing import Any, Generic, TypeVar

from pydantic import BaseModel, Field


T = TypeVar("T")


class ErrorItem(BaseModel):
    field: str | None = None
    code: str
    message: str


class APIResponse(BaseModel, Generic[T]):
    success: bool
    message: str
    data: T | None = None
    errors: list[ErrorItem] | None = None


class PaginationMeta(BaseModel):
    page: int = Field(ge=1)
    page_size: int = Field(ge=1)
    total_items: int = Field(ge=0)
    total_pages: int = Field(ge=0)


class PaginatedResult(BaseModel, Generic[T]):
    items: list[T]
    pagination: PaginationMeta


def success_response(message: str, data: Any = None) -> dict[str, Any]:
    """Build standardized success response dictionary."""
    return {
        "success": True,
        "message": message,
        "data": data,
        "errors": None,
    }


def error_response(message: str, errors: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    """Build standardized error response dictionary."""
    return {
        "success": False,
        "message": message,
        "data": None,
        "errors": errors or [],
    }

