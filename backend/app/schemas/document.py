"""Document management and OCR schemas."""

from datetime import date, datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field

from app.core.constants import DocumentCategory


class ExtractedFieldResponse(BaseModel):
    field: str
    value: Any
    confidence: float
    source_document_id: UUID | None = None
    page_number: int | None = None
    manual_confirmation_required: bool = False


class DocumentResponse(BaseModel):
    id: UUID
    user_id: UUID
    category: str
    original_filename: str
    mime_type: str
    file_size: int
    file_hash: str
    processing_status: str
    ocr_status: str
    ocr_confidence: float | None
    quality_score: float | None
    expiry_date: date | None
    verification_status: str
    version: int
    extracted_data: dict[str, Any] | None
    issues_detected: list[dict[str, Any]] | None
    uploaded_at: datetime
    updated_at: datetime


class DocumentCategoryUpdateRequest(BaseModel):
    category: DocumentCategory


class DocumentListQuery(BaseModel):
    category: DocumentCategory | None = None
    processing_status: str | None = None
    search: str | None = Field(default=None, max_length=100)
    page: int = Field(default=1, ge=1)
    page_size: int = Field(default=20, ge=1, le=100)

