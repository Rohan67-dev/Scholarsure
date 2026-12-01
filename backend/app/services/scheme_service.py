"""Scholarship scheme rules lookup and student document checklist service."""

import math
from uuid import UUID

from sqlalchemy.orm import Session

from app.core.constants import OFFICIAL_DISCLAIMER
from app.core.exceptions import NotFoundError
from app.models.scholarship_scheme import ScholarshipScheme
from app.models.user import User
from app.repositories.document_repository import DocumentRepository
from app.repositories.scheme_repository import SchemeRepository
from app.rules.document_rules import get_category_spec
from app.schemas.common import PaginatedResult, PaginationMeta
from app.schemas.scheme import (
    SchemeChecklistItem,
    SchemeChecklistResponse,
    SchemeRequirementsResponse,
    SchemeResponse,
)


class SchemeService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.scheme_repo = SchemeRepository(db)
        self.doc_repo = DocumentRepository(db)

    @staticmethod
    def _to_response(scheme: ScholarshipScheme) -> SchemeResponse:
        return SchemeResponse(
            id=scheme.id,
            name=scheme.name,
            description=scheme.description,
            scheme_code=scheme.scheme_code,
            eligibility_rules=scheme.eligibility_rules,
            required_documents=scheme.required_documents,
            optional_documents=scheme.optional_documents,
            version=scheme.version,
            effective_date=scheme.effective_date,
            source_reference=scheme.source_reference,
            last_verified_at=scheme.last_verified_at,
            is_demo=scheme.is_demo,
            is_active=scheme.is_active,
            disclaimer=OFFICIAL_DISCLAIMER,
        )

    def _get_scheme_or_404(self, scheme_id: UUID) -> ScholarshipScheme:
        scheme = self.scheme_repo.get_by_id(scheme_id)
        if scheme is None or not scheme.is_active:
            raise NotFoundError("Scholarship scheme not found.", code="SCHEME_NOT_FOUND")
        return scheme

    def list_schemes(
        self,
        search: str | None = None,
        category: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedResult[SchemeResponse]:
        items, total = self.scheme_repo.list_active(
            search=search,
            category=category,
            page=page,
            page_size=page_size,
        )
        total_pages = math.ceil(total / page_size) if total > 0 else 0
        return PaginatedResult[SchemeResponse](
            items=[self._to_response(item) for item in items],
            pagination=PaginationMeta(
                page=page,
                page_size=page_size,
                total_items=total,
                total_pages=total_pages,
            ),
        )

    def get_scheme(self, scheme_id: UUID) -> SchemeResponse:
        return self._to_response(self._get_scheme_or_404(scheme_id))

    def get_requirements(self, scheme_id: UUID) -> SchemeRequirementsResponse:
        scheme = self._get_scheme_or_404(scheme_id)
        req_docs = [
            {
                "category": cat,
                "display_name": get_category_spec(cat).display_name,
                "description": get_category_spec(cat).description,
                "has_expiry": get_category_spec(cat).has_expiry,
            }
            for cat in scheme.required_documents
        ]
        opt_docs = [
            {
                "category": cat,
                "display_name": get_category_spec(cat).display_name,
                "description": get_category_spec(cat).description,
                "has_expiry": get_category_spec(cat).has_expiry,
            }
            for cat in scheme.optional_documents
        ]
        return SchemeRequirementsResponse(
            scheme_id=scheme.id,
            scheme_code=scheme.scheme_code,
            scheme_name=scheme.name,
            version=scheme.version,
            is_demo=scheme.is_demo,
            required_documents=req_docs,
            optional_documents=opt_docs,
            eligibility_rules=scheme.eligibility_rules,
            disclaimer=OFFICIAL_DISCLAIMER,
        )

    def get_checklist(self, user: User, scheme_id: UUID) -> SchemeChecklistResponse:
        scheme = self._get_scheme_or_404(scheme_id)
        docs = self.doc_repo.get_all_for_user(user.id)
        by_cat = {}
        for d in docs:
            if d.category not in by_cat:
                by_cat[d.category] = d

        checklist: list[SchemeChecklistItem] = []
        req_uploaded = 0

        for cat in scheme.required_documents:
            spec = get_category_spec(cat)
            doc = by_cat.get(cat)
            if doc is not None:
                req_uploaded += 1
            checklist.append(
                SchemeChecklistItem(
                    category=cat,
                    display_name=spec.display_name,
                    required=True,
                    uploaded=doc is not None,
                    document_id=doc.id if doc else None,
                    processing_status=doc.processing_status if doc else None,
                    verification_status=doc.verification_status if doc else None,
                    notes=spec.description,
                )
            )

        for cat in scheme.optional_documents:
            spec = get_category_spec(cat)
            doc = by_cat.get(cat)
            checklist.append(
                SchemeChecklistItem(
                    category=cat,
                    display_name=spec.display_name,
                    required=False,
                    uploaded=doc is not None,
                    document_id=doc.id if doc else None,
                    processing_status=doc.processing_status if doc else None,
                    verification_status=doc.verification_status if doc else None,
                    notes=spec.description,
                )
            )

        return SchemeChecklistResponse(
            scheme_id=scheme.id,
            scheme_code=scheme.scheme_code,
            scheme_name=scheme.name,
            is_demo=scheme.is_demo,
            checklist=checklist,
            required_uploaded_count=req_uploaded,
            required_total_count=len(scheme.required_documents),
            disclaimer=OFFICIAL_DISCLAIMER,
        )

