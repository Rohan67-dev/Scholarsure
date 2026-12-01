"""Configurable scholarship scheme rule endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.db.database import get_db
from app.models.user import User
from app.schemas.common import success_response
from app.services.scheme_service import SchemeService


router = APIRouter(prefix="/schemes", tags=["Scholarship Schemes"])


@router.get("")
def list_schemes(
    search: str | None = Query(default=None, max_length=100),
    category: str | None = Query(default=None, max_length=50),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    db: Session = Depends(get_db),
):
    schemes = SchemeService(db).list_schemes(
        search=search,
        category=category,
        page=page,
        page_size=page_size,
    )
    return success_response("Scholarship schemes retrieved", schemes.model_dump(mode="json"))


@router.get("/{scheme_id}")
def get_scheme(scheme_id: UUID, db: Session = Depends(get_db)):
    scheme = SchemeService(db).get_scheme(scheme_id)
    return success_response("Scholarship scheme retrieved", scheme.model_dump(mode="json"))


@router.get("/{scheme_id}/requirements")
def get_scheme_requirements(scheme_id: UUID, db: Session = Depends(get_db)):
    reqs = SchemeService(db).get_requirements(scheme_id)
    return success_response("Scholarship requirements retrieved", reqs.model_dump(mode="json"))


@router.get("/{scheme_id}/checklist")
def get_scheme_checklist(
    scheme_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    checklist = SchemeService(db).get_checklist(current_user, scheme_id)
    return success_response("Scholarship document checklist generated", checklist.model_dump(mode="json"))

