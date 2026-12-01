"""Verification report generation and JSON/PDF export service."""

import io
import math
from typing import Any
from uuid import UUID

from reportlab.lib.pagesizes import A4
from reportlab.lib.units import mm
from reportlab.pdfgen import canvas
from sqlalchemy.orm import Session

from app.core.constants import OFFICIAL_DISCLAIMER, IssueSeverity
from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.models.user import User
from app.models.verification import Verification
from app.models.verification_issue import VerificationIssue
from app.repositories.profile_repository import ProfileRepository
from app.repositories.verification_repository import VerificationRepository
from app.schemas.common import PaginatedResult, PaginationMeta
from app.schemas.report import ReportDetailResponse, ReportSummaryResponse


class ReportService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.ver_repo = VerificationRepository(db)
        self.profile_repo = ProfileRepository(db)

    def _get_owned_verification(self, user: User, report_id: UUID) -> Verification:
        verification = self.ver_repo.get_by_id(report_id)
        if verification is None:
            raise NotFoundError("Verification report not found.", code="REPORT_NOT_FOUND")
        if verification.user_id != user.id:
            raise PermissionDeniedError("You do not have access to this report.")
        return verification

    @staticmethod
    def _serialize_issue(issue: VerificationIssue) -> dict[str, Any]:
        return {
            "id": str(issue.id),
            "category": issue.category,
            "severity": issue.severity,
            "title": issue.title,
            "description": issue.description,
            "affected_document_ids": issue.affected_document_ids or [],
            "affected_fields": issue.affected_fields or [],
            "detected_value": issue.detected_value,
            "expected_value": issue.expected_value,
            "suggestion": issue.suggestion,
            "confidence": issue.confidence,
            "manual_review_recommended": issue.manual_review_recommended,
            "resolved": issue.resolved,
        }

    def _to_summary(self, v: Verification) -> ReportSummaryResponse:
        summary = v.summary or {}
        docs_checked = summary.get("documents_checked", [])
        docs_missing = summary.get("missing_documents", [])

        counts = {sev.value: 0 for sev in IssueSeverity}
        affected_doc_ids: set[str] = set()
        next_steps: list[str] = []

        for issue in v.issues:
            counts[issue.severity] = counts.get(issue.severity, 0) + 1
            for doc_id in issue.affected_document_ids or []:
                affected_doc_ids.add(doc_id)
            if issue.suggestion and issue.suggestion not in next_steps:
                next_steps.append(issue.suggestion)

        if not next_steps:
            next_steps.append("Review all documents visually and verify details against official MahaDBT rules.")

        return ReportSummaryResponse(
            report_id=v.id,
            verification_id=v.id,
            user_id=v.user_id,
            scheme_id=v.scheme_id,
            scheme_name=summary.get("scheme_name"),
            generated_at=v.completed_at or v.created_at,
            overall_status=v.status,
            readiness_score=v.readiness_score,
            score_explanation=summary.get("score_explanation", []),
            documents_checked_count=len(docs_checked),
            documents_missing_count=len(docs_missing),
            documents_with_issues_count=len(affected_doc_ids),
            issues_by_severity=counts,
            next_steps=next_steps[:10],
            disclaimer=OFFICIAL_DISCLAIMER,
        )

    def list_reports(
        self,
        user: User,
        status: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedResult[ReportSummaryResponse]:
        items, total = self.ver_repo.list_by_user(
            user_id=user.id,
            status=status,
            page=page,
            page_size=page_size,
        )
        total_pages = math.ceil(total / page_size) if total > 0 else 0
        return PaginatedResult[ReportSummaryResponse](
            items=[self._to_summary(v) for v in items],
            pagination=PaginationMeta(
                page=page,
                page_size=page_size,
                total_items=total,
                total_pages=total_pages,
            ),
        )

    def get_summary(self, user: User, report_id: UUID) -> ReportSummaryResponse:
        verification = self._get_owned_verification(user, report_id)
        return self._to_summary(verification)

    def get_detail(self, user: User, report_id: UUID) -> ReportDetailResponse:
        v = self._get_owned_verification(user, report_id)
        summary = v.summary or {}
        docs_checked = summary.get("documents_checked", [])
        docs_missing = summary.get("missing_documents", [])

        by_severity: dict[str, list[dict[str, Any]]] = {sev.value: [] for sev in IssueSeverity}
        system_detected: list[dict[str, Any]] = []
        potential_problems: list[dict[str, Any]] = []
        user_confirmed: list[dict[str, Any]] = []
        manual_recommendations: list[dict[str, Any]] = []
        affected_doc_ids: set[str] = set()
        suggested_actions: list[str] = []

        for issue in v.issues:
            serialized = self._serialize_issue(issue)
            by_severity.setdefault(issue.severity, []).append(serialized)
            for doc_id in issue.affected_document_ids or []:
                affected_doc_ids.add(doc_id)

            if issue.resolved:
                user_confirmed.append(serialized)
            elif issue.severity in {IssueSeverity.CRITICAL.value, IssueSeverity.HIGH.value} and not issue.manual_review_recommended:
                system_detected.append(serialized)
            elif issue.severity in {IssueSeverity.CRITICAL.value, IssueSeverity.HIGH.value}:
                system_detected.append(serialized)
            else:
                potential_problems.append(serialized)

            if issue.manual_review_recommended:
                manual_recommendations.append(serialized)

            if issue.suggestion and issue.suggestion not in suggested_actions:
                suggested_actions.append(issue.suggestion)

        profile = self.profile_repo.get_by_user_id(user.id)
        if profile:
            user_confirmed.append(
                {
                    "source": "student_profile",
                    "full_name": user.full_name,
                    "domicile_status": profile.domicile_status,
                    "student_category": profile.student_category,
                }
            )

        docs_with_issues = [d for d in docs_checked if d.get("document_id") in affected_doc_ids]

        scheme_info = None
        if v.scheme is not None:
            scheme_info = {
                "id": str(v.scheme.id),
                "scheme_code": v.scheme.scheme_code,
                "name": v.scheme.name,
                "version": v.scheme.version,
                "is_demo": v.scheme.is_demo,
            }

        return ReportDetailResponse(
            report_id=v.id,
            verification_id=v.id,
            user_id=v.user_id,
            scheme=scheme_info,
            generated_at=v.completed_at or v.created_at,
            overall_status=v.status,
            readiness_score=v.readiness_score,
            score_explanation=summary.get("score_explanation", []),
            documents_checked=docs_checked,
            documents_missing=docs_missing,
            documents_with_issues=docs_with_issues,
            cross_document_comparison_summary=summary.get("comparison_summary", {}),
            certificate_validity_summary={"items": summary.get("certificate_validity_summary", [])},
            ocr_summary={"documents": summary.get("ocr_summary", [])},
            issues_by_severity=by_severity,
            findings_classification={
                "system_detected_problems": system_detected,
                "potential_problems": potential_problems,
                "user_confirmed_information": user_confirmed,
                "manual_verification_recommendations": manual_recommendations,
            },
            suggested_actions=suggested_actions,
            disclaimer=OFFICIAL_DISCLAIMER,
        )

    def export_pdf(self, user: User, report_id: UUID) -> bytes:
        detail = self.get_detail(user, report_id)
        buffer = io.BytesIO()
        pdf = canvas.Canvas(buffer, pagesize=A4)
        width, height = A4
        y = height - 20 * mm

        def write_line(text: str, font: str = "Helvetica", size: int = 10, step: float = 5.5 * mm) -> None:
            nonlocal y
            if y < 22 * mm:
                pdf.showPage()
                y = height - 20 * mm
            pdf.setFont(font, size)
            # Wrap long lines safely at 95 characters
            while len(text) > 95:
                chunk = text[:95]
                pdf.drawString(18 * mm, y, chunk)
                text = text[95:]
                y -= step
                if y < 22 * mm:
                    pdf.showPage()
                    y = height - 20 * mm
                    pdf.setFont(font, size)
            pdf.drawString(18 * mm, y, text)
            y -= step

        write_line("ScholarSure - Document Readiness Verification Report", "Helvetica-Bold", 14, 8 * mm)
        write_line(f"Report ID: {detail.report_id}", "Helvetica", 9, 5 * mm)
        write_line(f"Generated At: {detail.generated_at.isoformat()}", "Helvetica", 9, 5 * mm)
        scheme_name = detail.scheme["name"] if detail.scheme else "General Readiness Check"
        write_line(f"Scheme / Rule Set: {scheme_name}", "Helvetica", 10, 5.5 * mm)
        write_line(f"Overall Status: {detail.overall_status}", "Helvetica-Bold", 11, 6 * mm)
        write_line(f"Readiness Score: {detail.readiness_score} / 100", "Helvetica-Bold", 11, 7 * mm)

        write_line("Documents Checked:", "Helvetica-Bold", 11, 6 * mm)
        if not detail.documents_checked:
            write_line("- None uploaded", "Helvetica", 9, 5 * mm)
        for d in detail.documents_checked:
            write_line(
                f"- {d.get('category')} ({d.get('original_filename')}): {d.get('verification_status')}",
                "Helvetica",
                9,
                5 * mm,
            )

        write_line("Missing Required Documents:", "Helvetica-Bold", 11, 6 * mm)
        if not detail.documents_missing:
            write_line("- None missing", "Helvetica", 9, 5 * mm)
        for m in detail.documents_missing:
            write_line(f"- {m.get('display_name')} ({m.get('category')})", "Helvetica", 9, 5 * mm)

        write_line("Detected Issues:", "Helvetica-Bold", 11, 6 * mm)
        total_issues = sum(len(v) for v in detail.issues_by_severity.values())
        if total_issues == 0:
            write_line("- No issues detected.", "Helvetica", 9, 5 * mm)
        for sev in ("CRITICAL", "HIGH", "MEDIUM", "LOW", "INFO"):
            for issue in detail.issues_by_severity.get(sev, []):
                write_line(f"[{sev}] {issue.get('title')}", "Helvetica-Bold", 9, 4.5 * mm)
                write_line(f"   Suggestion: {issue.get('suggestion')}", "Helvetica", 8, 4.5 * mm)

        y -= 4 * mm
        write_line("Disclaimer:", "Helvetica-Bold", 9, 5 * mm)
        write_line(detail.disclaimer, "Helvetica", 8, 4.5 * mm)

        pdf.save()
        return buffer.getvalue()

