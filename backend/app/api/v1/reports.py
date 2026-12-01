"""Verification report viewing and export endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, Response
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.common import success_response
from app.schemas.report import ReportExportRequest
from app.services.report_service import ReportService


router = APIRouter(prefix="/reports", tags=["Reports"])


@router.get("")
def list_reports(
    status_filter: str | None = Query(default=None, alias="status"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    reports = ReportService(db).list_reports(
        user=current_user,
        status=status_filter,
        page=page,
        page_size=page_size,
    )
    return success_response("Reports retrieved successfully", reports.model_dump(mode="json"))


@router.get("/{report_id}")
def get_report(
    report_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    report = ReportService(db).get_detail(current_user, report_id)
    return success_response("Verification report retrieved", report.model_dump(mode="json"))


@router.get("/{report_id}/summary")
def get_report_summary(
    report_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    summary = ReportService(db).get_summary(current_user, report_id)
    return success_response("Verification report summary retrieved", summary.model_dump(mode="json"))


@router.post("/{report_id}/export")
def export_report(
    report_id: UUID,
    payload: ReportExportRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    req = payload or ReportExportRequest()
    service = ReportService(db)
    if req.format == "pdf":
        pdf_bytes = service.export_pdf(current_user, report_id)
        return Response(
            content=pdf_bytes,
            media_type="application/pdf",
            headers={
                "Content-Disposition": f'attachment; filename="scholarsure-report-{report_id}.pdf"',
                "X-Content-Type-Options": "nosniff",
            },
        )
    detail = service.get_detail(current_user, report_id)
    return success_response("Report exported as JSON", detail.model_dump(mode="json"))

