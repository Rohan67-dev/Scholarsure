"""Idempotent database seeder for illustrative DEMO_RULES scholarship schemes."""

from datetime import datetime, timezone

from sqlalchemy.orm import Session

from app.models.scholarship_scheme import ScholarshipScheme
from app.repositories.scheme_repository import SchemeRepository
from app.rules.scholarship_rules import DEMO_RULES


def seed_demo_schemes(db: Session) -> int:
    """Insert illustrative demo scholarship rules if not already present."""
    repo = SchemeRepository(db)
    inserted = 0
    now = datetime.now(timezone.utc)
    for rule in DEMO_RULES:
        existing = repo.get_by_code(rule["scheme_code"])
        if existing is None:
            scheme = ScholarshipScheme(
                name=rule["name"],
                description=rule["description"],
                scheme_code=rule["scheme_code"],
                eligibility_rules=rule["eligibility_rules"],
                required_documents=rule["required_documents"],
                optional_documents=rule["optional_documents"],
                version=rule["version"],
                effective_date=rule["effective_date"],
                source_reference=rule["source_reference"],
                last_verified_at=now,
                is_demo=rule["is_demo"],
                is_active=True,
            )
            repo.upsert_by_code(scheme)
            inserted += 1
    if inserted:
        db.commit()
    return inserted

