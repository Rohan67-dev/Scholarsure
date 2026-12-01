"""Scholarship scheme and rules schemas."""

from datetime import date, datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel


class SchemeResponse(BaseModel):
    id: UUID
    name: str
    description: str
    scheme_code: str
    eligibility_rules: dict[str, Any]
    required_documents: list[str]
    optional_documents: list[str]
    version: str
    effective_date: date | None
    source_reference: str
    last_verified_at: datetime | None
    is_demo: bool
    is_active: bool
    disclaimer: str


class SchemeRequirementsResponse(BaseModel):
    scheme_id: UUID
    scheme_code: str
    scheme_name: str
    version: str
    is_demo: bool
    required_documents: list[dict[str, Any]]
    optional_documents: list[dict[str, Any]]
    eligibility_rules: dict[str, Any]
    disclaimer: str


class SchemeChecklistItem(BaseModel):
    category: str
    display_name: str
    required: bool
    uploaded: bool
    document_id: UUID | None = None
    processing_status: str | None = None
    verification_status: str | None = None
    notes: str | None = None


class SchemeChecklistResponse(BaseModel):
    scheme_id: UUID
    scheme_code: str
    scheme_name: str
    is_demo: bool
    checklist: list[SchemeChecklistItem]
    required_uploaded_count: int
    required_total_count: int
    disclaimer: str

