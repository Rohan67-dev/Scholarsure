"""Document data access repository."""

from uuid import UUID

from sqlalchemy import asc, desc, func, select
from sqlalchemy.orm import Session

from app.models.document import Document


class DocumentRepository:
    def __init__(self, db: Session) -> None:
        self.db = db

    def create(self, document: Document) -> Document:
        self.db.add(document)
        self.db.flush()
        return document

    def get_by_id(self, document_id: UUID) -> Document | None:
        return self.db.get(Document, document_id)

    def get_by_user_and_hash(self, user_id: UUID, file_hash: str) -> Document | None:
        stmt = (
            select(Document)
            .where(Document.user_id == user_id, Document.file_hash == file_hash)
            .limit(1)
        )
        return self.db.scalar(stmt)

    def count_by_user_and_category(self, user_id: UUID, category: str) -> int:
        stmt = select(func.count(Document.id)).where(
            Document.user_id == user_id,
            Document.category == category,
        )
        return int(self.db.scalar(stmt) or 0)

    def list_by_user(
        self,
        user_id: UUID,
        category: str | None = None,
        processing_status: str | None = None,
        search: str | None = None,
        sort_by: str = "uploaded_at",
        sort_order: str = "desc",
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[list[Document], int]:
        stmt = select(Document).where(Document.user_id == user_id)
        count_stmt = select(func.count(Document.id)).where(Document.user_id == user_id)

        if category:
            stmt = stmt.where(Document.category == category)
            count_stmt = count_stmt.where(Document.category == category)
        if processing_status:
            stmt = stmt.where(Document.processing_status == processing_status)
            count_stmt = count_stmt.where(Document.processing_status == processing_status)
        if search:
            like = f"%{search.strip()}%"
            stmt = stmt.where(Document.original_filename.ilike(like))
            count_stmt = count_stmt.where(Document.original_filename.ilike(like))

        sort_col = {
            "uploaded_at": Document.uploaded_at,
            "category": Document.category,
            "original_filename": Document.original_filename,
            "file_size": Document.file_size,
        }.get(sort_by, Document.uploaded_at)
        order_fn = asc if sort_order.lower() == "asc" else desc

        total = int(self.db.scalar(count_stmt) or 0)
        stmt = stmt.order_by(order_fn(sort_col)).offset((page - 1) * page_size).limit(page_size)
        items = list(self.db.scalars(stmt).all())
        return items, total

    def get_all_for_user(self, user_id: UUID, document_ids: list[UUID] | None = None) -> list[Document]:
        stmt = select(Document).where(Document.user_id == user_id)
        if document_ids:
            stmt = stmt.where(Document.id.in_(document_ids))
        stmt = stmt.order_by(desc(Document.uploaded_at))
        return list(self.db.scalars(stmt).all())

    def delete(self, document: Document) -> None:
        self.db.delete(document)
        self.db.flush()

