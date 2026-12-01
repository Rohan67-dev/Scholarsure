"""Verification engine request and response schemas."""

from datetime import datetime
from typing import Any
from uuid import UUID

from pydantic import BaseModel, Field


class VerificationRunRequest(BaseModel):
    scheme_id: UUID | None = None
    scheme_code: str | None = Field(default=None, max_length=64)
    document_ids: list[UUID] | None = None


class VerificationIssueResponse(BaseModel):
    id: UUID
    verification_id: UUID
    category: str
    severity: str
    title: str
    description: str
    affected_document_ids: list[str]
    affected_fields: list[str]
    detected_value: str | None
    expected_value: str | None
    suggestion: str
    confidence: float
    manual_review_recommended: bool
    resolved: bool
    created_at: datetime


class VerificationResponse(BaseModel):
    id: UUID
    user_id: UUID
    scheme_id: UUID | None
    status: str
    readiness_score: float
    rules_version: str
    summary: dict[str, Any]
    created_at: datetime
    completed_at: datetime | None


class VerificationDetailResponse(VerificationResponse):
    issues: list[VerificationIssueResponse]

