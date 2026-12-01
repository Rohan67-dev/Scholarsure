"""Verification and verification issue data access repository."""

from uuid import UUID

from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session, selectinload

from app.models.verification import Verification
from app.models.verification_issue import VerificationIssue


class VerificationRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, verification: Verification) -> Verification:
        self.db.add(verification)
        self.db.flush()
        return verification

    def add_issues(self, issues: list[VerificationIssue]) -> None:
        self.db.add_all(issues)
        self.db.flush()

    def get_by_id(self, verification_id: UUID) -> Verification | None:
        stmt = (
            select(Verification)
            .options(selectinload(Verification.issues), selectinload(Verification.scheme))
            .where(Verification.id == verification_id)
        )
        return self.db.scalar(stmt)

    def list_by_user(
        self,
        user_id: UUID,
        status: str | None = None,
        scheme_id: UUID | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[Verification], int]:
        stmt = (
            select(Verification)
            .options(selectinload(Verification.issues), selectinload(Verification.scheme))
            .where(Verification.user_id == user_id)
        )
        count_stmt = select(func.count(Verification.id)).where(Verification.user_id == user_id)

        if status:
            stmt = stmt.where(Verification.status == status)
            count_stmt = count_stmt.where(Verification.status == status)
        if scheme_id:
            stmt = stmt.where(Verification.scheme_id == scheme_id)
            count_stmt = count_stmt.where(Verification.scheme_id == scheme_id)

        total = int(self.db.scalar(count_stmt) or 0)
        stmt = stmt.order_by(desc(Verification.created_at)).offset((page - 1) * page_size).limit(page_size)
        items = list(self.db.scalars(stmt).all())
        return items, total

    def get_issues_for_verification(
        self,
        verification_id: UUID,
        severity: str | None = None,
        category: str | None = None,
    ) -> list[VerificationIssue]:
        stmt = select(VerificationIssue).where(VerificationIssue.verification_id == verification_id)
        if severity:
            stmt = stmt.where(VerificationIssue.severity == severity)
        if category:
            stmt = stmt.where(VerificationIssue.category == category)
        stmt = stmt.order_by(desc(VerificationIssue.created_at))
        return list(self.db.scalars(stmt).all())

    def delete_issues_for_verification(self, verification_id: UUID) -> None:
        stmt = select(VerificationIssue).where(VerificationIssue.verification_id == verification_id)
        for issue in self.db.scalars(stmt).all():
            self.db.delete(issue)
        self.db.flush()

