"""Verification report schemas."""

from datetime import datetime
from typing import Any, Literal
from uuid import UUID

from pydantic import BaseModel


class ReportSummaryResponse(BaseModel):
    report_id: UUID
    verification_id: UUID
    user_id: UUID
    scheme_id: UUID | None
    scheme_name: str | None
    generated_at: datetime
    overall_status: str
    readiness_score: float
    score_explanation: list[str]
    documents_checked_count: int
    documents_missing_count: int
    documents_with_issues_count: int
    issues_by_severity: dict[str, int]
    next_steps: list[str]
    disclaimer: str


class ReportDetailResponse(BaseModel):
    report_id: UUID
    verification_id: UUID
    user_id: UUID
    scheme: dict[str, Any] | None
    generated_at: datetime
    overall_status: str
    readiness_score: float
    score_explanation: list[str]
    documents_checked: list[dict[str, Any]]
    documents_missing: list[dict[str, Any]]
    documents_with_issues: list[dict[str, Any]]
    cross_document_comparison_summary: dict[str, Any]
    certificate_validity_summary: dict[str, Any]
    ocr_summary: dict[str, Any]
    issues_by_severity: dict[str, list[dict[str, Any]]]
    findings_classification: dict[str, list[dict[str, Any]]]
    suggested_actions: list[str]
    disclaimer: str


class ReportExportRequest(BaseModel):
    format: Literal["json", "pdf"] = "pdf"

