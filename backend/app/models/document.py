"""Document ORM model."""

import uuid
from datetime import date, datetime
from typing import Any

from sqlalchemy import Date, DateTime, Float, ForeignKey, Index, Integer, String, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.constants import DocumentVerificationStatus, OCRStatus, ProcessingStatus
from app.db.base import Base, JSONVariant, utc_now


class Document(Base):
    __tablename__ = "documents"
    __table_args__ = (
        Index("ix_documents_user_hash", "user_id", "file_hash"),
        Index("ix_documents_user_category", "user_id", "category"),
    )

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    user_id: Mapped[uuid.UUID] = mapped_column(
        Uuid(as_uuid=True),
        ForeignKey("users.id", ondelete="CASCADE"),
        index=True,
        nullable=False,
    )
    category: Mapped[str] = mapped_column(String(64), index=True, nullable=False)
    original_filename: Mapped[str] = mapped_column(String(255), nullable=False)
    storage_key: Mapped[str] = mapped_column(String(255), unique=True, nullable=False)
    mime_type: Mapped[str] = mapped_column(String(100), nullable=False)
    file_size: Mapped[int] = mapped_column(Integer, nullable=False)
    file_hash: Mapped[str] = mapped_column(String(64), index=True, nullable=False)

    processing_status: Mapped[str] = mapped_column(
        String(32),
        default=ProcessingStatus.UPLOADED.value,
        nullable=False,
    )
    ocr_status: Mapped[str] = mapped_column(
        String(32),
        default=OCRStatus.PENDING.value,
        nullable=False,
    )
    extracted_data: Mapped[dict[str, Any] | None] = mapped_column(JSONVariant, nullable=True)
    ocr_confidence: Mapped[float | None] = mapped_column(Float, nullable=True)
    quality_score: Mapped[float | None] = mapped_column(Float, nullable=True)
    expiry_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    verification_status: Mapped[str] = mapped_column(
        String(32),
        default=DocumentVerificationStatus.UNVERIFIED.value,
        nullable=False,
    )
    version: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    issues_detected: Mapped[list[dict[str, Any]] | None] = mapped_column(JSONVariant, nullable=True)

    uploaded_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        nullable=False,
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        default=utc_now,
        onupdate=utc_now,
        nullable=False,
    )

    user: Mapped["User"] = relationship(back_populates="documents")

