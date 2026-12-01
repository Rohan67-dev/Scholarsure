"""Certificate expiration and validity evaluation rules."""

from dataclasses import dataclass
from datetime import date

from app.core.constants import IssueCategory, IssueSeverity
from app.rules.document_rules import get_category_spec
from app.utils.date_utils import compute_maharashtra_fy_end, days_until_expiry, parse_flexible_date


@dataclass
class ExpiryEvaluation:
    status: str  # VALID | EXPIRED | EXPIRING_SOON | UNKNOWN
    expiry_date: date | None
    issue_date: date | None
    days_remaining: int | None
    issue_category: IssueCategory | None = None
    severity: IssueSeverity | None = None
    title: str | None = None
    description: str | None = None
    suggestion: str | None = None


def evaluate_document_expiry(
    category: str,
    stored_expiry_date: date | None,
    extracted_fields: dict,
    reference_date: date | None = None,
) -> ExpiryEvaluation:
    """Evaluate certificate expiration rules for a document."""
    ref = reference_date or date.today()
    spec = get_category_spec(category)

    issue_raw = (extracted_fields.get("issue_date") or {}).get("value")
    expiry_raw = (extracted_fields.get("expiry_date") or {}).get("value")

    issue_dt = parse_flexible_date(issue_raw)
    expiry_dt = stored_expiry_date or parse_flexible_date(expiry_raw)

    # For Maharashtra income certificates without explicit valid-till date, infer FY end as advisory
    inferred_fy = False
    if expiry_dt is None and category == "income_certificate" and issue_dt is not None:
        expiry_dt = compute_maharashtra_fy_end(issue_dt)
        inferred_fy = True

    if not spec.has_expiry and expiry_dt is None:
        return ExpiryEvaluation(
            status="NOT_APPLICABLE",
            expiry_date=None,
            issue_date=issue_dt,
            days_remaining=None,
        )

    if expiry_dt is None:
        return ExpiryEvaluation(
            status="UNKNOWN",
            expiry_date=None,
            issue_date=issue_dt,
            days_remaining=None,
            issue_category=IssueCategory.MISSING_FIELD,
            severity=IssueSeverity.MEDIUM,
            title=f"Validity date not detected on {spec.display_name}",
            description=(
                f"Could not detect an expiration or issue date on your {spec.display_name}. "
                "Certificates with limited validity (such as Income or Non-Creamy Layer certificates) "
                "must be valid for the current academic/financial year."
            ),
            suggestion=f"Manually verify the validity period printed on your {spec.display_name}.",
        )

    remaining = days_until_expiry(expiry_dt, ref)
    assert remaining is not None

    if remaining < 0:
        note = " (estimated from financial year end)" if inferred_fy else ""
        return ExpiryEvaluation(
            status="EXPIRED",
            expiry_date=expiry_dt,
            issue_date=issue_dt,
            days_remaining=remaining,
            issue_category=IssueCategory.EXPIRED_CERTIFICATE,
            severity=IssueSeverity.CRITICAL,
            title=f"{spec.display_name} appears expired",
            description=(
                f"The {spec.display_name} expired on {expiry_dt.isoformat()}{note} "
                f"({abs(remaining)} day(s) ago)."
            ),
            suggestion=f"Obtain a renewed {spec.display_name} valid for the current academic/financial year before applying.",
        )

    if remaining <= spec.expiring_soon_days:
        return ExpiryEvaluation(
            status="EXPIRING_SOON",
            expiry_date=expiry_dt,
            issue_date=issue_dt,
            days_remaining=remaining,
            issue_category=IssueCategory.EXPIRING_CERTIFICATE,
            severity=IssueSeverity.MEDIUM,
            title=f"{spec.display_name} is expiring soon",
            description=(
                f"The {spec.display_name} is set to expire on {expiry_dt.isoformat()} "
                f"({remaining} day(s) remaining)."
            ),
            suggestion="Consider renewing this certificate if scholarship disbursement or verification takes longer.",
        )

    return ExpiryEvaluation(
        status="VALID",
        expiry_date=expiry_dt,
        issue_date=issue_dt,
        days_remaining=remaining,
    )

