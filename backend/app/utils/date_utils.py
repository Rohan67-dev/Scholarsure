"""Date parsing and certificate expiry helpers."""

from datetime import date, datetime


COMMON_DATE_FORMATS = (
    "%d/%m/%Y",
    "%d-%m-%Y",
    "%d.%m.%Y",
    "%Y-%m-%d",
    "%Y/%m/%d",
    "%d %b %Y",
    "%d %B %Y",
    "%d-%b-%Y",
    "%d-%B-%Y",
)


def parse_flexible_date(raw: str | date | None) -> date | None:
    """Parse common Indian and ISO date formats into a date object."""
    if raw is None:
        return None
    if isinstance(raw, date) and not isinstance(raw, datetime):
        return raw
    if isinstance(raw, datetime):
        return raw.date()

    cleaned = " ".join(str(raw).strip().split())
    if not cleaned:
        return None
    for fmt in COMMON_DATE_FORMATS:
        try:
            return datetime.strptime(cleaned, fmt).date()
        except ValueError:
            continue
    return None


def days_until_expiry(expiry: date | None, reference_date: date | None = None) -> int | None:
    """Return number of days remaining until expiry (negative if already expired)."""
    if expiry is None:
        return None
    ref = reference_date or date.today()
    return (expiry - ref).days


def compute_maharashtra_fy_end(issue_date: date) -> date:
    """Compute March 31 end of the financial year for a given issue date."""
    if issue_date.month >= 4:
        return date(issue_date.year + 1, 3, 31)
    return date(issue_date.year, 3, 31)

