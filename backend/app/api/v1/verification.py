"""Verification workflow endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.common import success_response
from app.schemas.verification import VerificationRunRequest
from app.services.verification_service import VerificationService


router = APIRouter(prefix="/verification", tags=["Verification"])


@router.post("/run", status_code=status.HTTP_201_CREATED)
def run_verification(
    payload: VerificationRunRequest | None = None,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    req = payload or VerificationRunRequest()
    result = VerificationService(db).run_verification(current_user, req)
    return success_response("Verification completed", result.model_dump(mode="json"))


@router.get("")
def list_verifications(
    status_filter: str | None = Query(default=None, alias="status"),
    scheme_id: UUID | None = Query(default=None),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = VerificationService(db).list_verifications(
        user=current_user,
        status=status_filter,
        scheme_id=scheme_id,
        page=page,
        page_size=page_size,
    )
    return success_response("Verification history retrieved", result.model_dump(mode="json"))


@router.get("/{verification_id}")
def get_verification(
    verification_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = VerificationService(db).get_verification(current_user, verification_id)
    return success_response("Verification details retrieved", result.model_dump(mode="json"))


@router.get("/{verification_id}/issues")
def get_verification_issues(
    verification_id: UUID,
    severity: str | None = Query(default=None),
    category: str | None = Query(default=None),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    issues = VerificationService(db).get_verification_issues(
        user=current_user,
        verification_id=verification_id,
        severity=severity,
        category=category,
    )
    return success_response(
        "Verification issues retrieved",
        [item.model_dump(mode="json") for item in issues],
    )


@router.post("/{verification_id}/recheck")
def recheck_verification(
    verification_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = VerificationService(db).recheck_verification(current_user, verification_id)
    return success_response("Verification rechecked successfully", result.model_dump(mode="json"))

