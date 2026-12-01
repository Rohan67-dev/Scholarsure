"""ScholarshipScheme ORM model for configurable scholarship rules."""

import uuid
from datetime import date, datetime
from typing import Any

from sqlalchemy import Boolean, Date, DateTime, String, Text, Uuid
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.db.base import Base, JSONVariant, TimestampMixin


class ScholarshipScheme(Base, TimestampMixin):
    __tablename__ = "scholarship_schemes"

    id: Mapped[uuid.UUID] = mapped_column(Uuid(as_uuid=True), primary_key=True, default=uuid.uuid4)
    name: Mapped[str] = mapped_column(String(255), nullable=False)
    description: Mapped[str] = mapped_column(Text, nullable=False)
    scheme_code: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    eligibility_rules: Mapped[dict[str, Any]] = mapped_column(JSONVariant, default=dict, nullable=False)
    required_documents: Mapped[list[str]] = mapped_column(JSONVariant, default=list, nullable=False)
    optional_documents: Mapped[list[str]] = mapped_column(JSONVariant, default=list, nullable=False)
    version: Mapped[str] = mapped_column(String(32), default="1.0.0-demo", nullable=False)
    effective_date: Mapped[date | None] = mapped_column(Date, nullable=True)
    source_reference: Mapped[str] = mapped_column(String(500), nullable=False)
    last_verified_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
    is_demo: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    is_active: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)

    verifications: Mapped[list["Verification"]] = relationship(back_populates="scheme")

