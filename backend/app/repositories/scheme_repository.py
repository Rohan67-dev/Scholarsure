"""Scholarship scheme data access repository."""

from uuid import UUID

from sqlalchemy import asc, func, select
from sqlalchemy.orm import Session

from app.models.scholarship_scheme import ScholarshipScheme


class SchemeRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def get_by_id(self, scheme_id: UUID) -> ScholarshipScheme | None:
        return self.db.get(ScholarshipScheme, scheme_id)

    def get_by_code(self, scheme_code: str) -> ScholarshipScheme | None:
        stmt = select(ScholarshipScheme).where(ScholarshipScheme.scheme_code == scheme_code)
        return self.db.scalar(stmt)

    def list_active(
        self,
        search: str | None = None,
        category: str | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[ScholarshipScheme], int]:
        stmt = select(ScholarshipScheme).where(ScholarshipScheme.is_active.is_(True))
        count_stmt = select(func.count(ScholarshipScheme.id)).where(ScholarshipScheme.is_active.is_(True))

        if search:
            like = f"%{search.strip()}%"
            stmt = stmt.where(
                ScholarshipScheme.name.ilike(like) | ScholarshipScheme.description.ilike(like)
            )
            count_stmt = count_stmt.where(
                ScholarshipScheme.name.ilike(like) | ScholarshipScheme.description.ilike(like)
            )

        items_all = list(self.db.scalars(stmt.order_by(asc(ScholarshipScheme.name))).all())
        if category:
            cat_upper = category.strip().upper()
            items_all = [
                item
                for item in items_all
                if not item.eligibility_rules.get("eligible_categories")
                or cat_upper in [c.upper() for c in item.eligibility_rules.get("eligible_categories", [])]
            ]
        total = len(items_all)
        start = (page - 1) * page_size
        return items_all[start : start + page_size], total

    def upsert_by_code(self, scheme: ScholarshipScheme) -> ScholarshipScheme:
        existing = self.get_by_code(scheme.scheme_code)
        if existing is None:
            self.db.add(scheme)
            self.db.flush()
            return scheme
        return existing

