"""Cross-document normalization and comparison rules."""

import re
from dataclasses import dataclass

from rapidfuzz import fuzz

from app.utils.date_utils import parse_flexible_date


HONORIFICS = {"mr", "mrs", "ms", "miss", "shri", "smt", "ku", "kum", "kumari", "dr", "prof", "late"}


def normalize_transliteration(text: str) -> str:
    """Normalize common Indian English transliteration variations for comparison."""
    s = text.lower().strip()
    replacements = (
        ("ee", "i"),
        ("oo", "u"),
        ("ph", "f"),
        ("bh", "b"),
        ("dh", "d"),
        ("gh", "g"),
        ("kh", "k"),
        ("th", "t"),
        ("w", "v"),
        ("aa", "a"),
    )
    for src, dst in replacements:
        s = s.replace(src, dst)
    return s


def normalize_name(name: str) -> str:
    """Normalize a person's name by removing honorifics, punctuation, and extra spaces."""
    cleaned = re.sub(r"[^a-zA-Z\s]", " ", name.lower())
    tokens = [tok for tok in cleaned.split() if tok and tok not in HONORIFICS]
    return " ".join(tokens)


def _is_initial_match(short_tok: str, full_tok: str) -> bool:
    return len(short_tok) == 1 and full_tok.startswith(short_tok)


@dataclass
class NameComparisonResult:
    status: str  # EXACT | MINOR_VARIATION | MAJOR_MISMATCH
    similarity: float
    explanation: str
    manual_review_recommended: bool


def compare_names(name_a: str, name_b: str) -> NameComparisonResult:
    """Compare two names using exact, token, transliteration, and fuzzy rules."""
    norm_a = normalize_name(name_a)
    norm_b = normalize_name(name_b)

    if not norm_a or not norm_b:
        return NameComparisonResult(
            status="MAJOR_MISMATCH",
            similarity=0.0,
            explanation="One or both names are empty after normalization.",
            manual_review_recommended=True,
        )

    if norm_a == norm_b:
        return NameComparisonResult(
            status="EXACT",
            similarity=100.0,
            explanation="Names match exactly after spacing/case/honorific normalization.",
            manual_review_recommended=False,
        )

    tokens_a = norm_a.split()
    tokens_b = norm_b.split()

    # Same tokens in different order (e.g. "Surname Firstname Middlename" vs "Firstname Middlename Surname")
    if sorted(tokens_a) == sorted(tokens_b):
        return NameComparisonResult(
            status="MINOR_VARIATION",
            similarity=95.0,
            explanation="Same name parts appear in a different order (e.g., surname-first format).",
            manual_review_recommended=True,
        )

    # First + Last match with missing middle name
    if len(tokens_a) >= 2 and len(tokens_b) >= 2 and tokens_a[0] == tokens_b[0] and tokens_a[-1] == tokens_b[-1]:
        return NameComparisonResult(
            status="MINOR_VARIATION",
            similarity=90.0,
            explanation="First and last names match; middle name appears omitted or differs.",
            manual_review_recommended=True,
        )

    # Initial match check (e.g., "R. K. Patil" vs "Rohan Kumar Patil")
    if len(tokens_a) == len(tokens_b):
        all_match_or_initial = all(
            ta == tb or _is_initial_match(ta, tb) or _is_initial_match(tb, ta)
            for ta, tb in zip(tokens_a, tokens_b)
        )
        if all_match_or_initial:
            return NameComparisonResult(
                status="MINOR_VARIATION",
                similarity=88.0,
                explanation="Names match using initials.",
                manual_review_recommended=True,
            )

    # Transliteration-aware fuzzy similarity
    trans_a = normalize_transliteration(norm_a)
    trans_b = normalize_transliteration(norm_b)
    raw_score = float(fuzz.token_sort_ratio(norm_a, norm_b))
    trans_score = float(fuzz.token_sort_ratio(trans_a, trans_b))
    best_score = round(max(raw_score, trans_score), 2)

    if best_score >= 82.0:
        return NameComparisonResult(
            status="MINOR_VARIATION",
            similarity=best_score,
            explanation=(
                f"Minor spelling or transliteration variation detected (similarity {best_score}%). "
                "Manual check recommended rather than assuming an error."
            ),
            manual_review_recommended=True,
        )

    return NameComparisonResult(
        status="MAJOR_MISMATCH",
        similarity=best_score,
        explanation=f"Significant name difference detected (similarity {best_score}%).",
        manual_review_recommended=True,
    )


def compare_dates_of_birth(dob_a: str, dob_b: str) -> tuple[str, str]:
    """Compare two DOB values across documents/profile. Returns (status, explanation)."""
    parsed_a = parse_flexible_date(dob_a)
    parsed_b = parse_flexible_date(dob_b)
    if parsed_a is None or parsed_b is None:
        return "UNPARSEABLE", "One or both dates of birth could not be parsed reliably."
    if parsed_a == parsed_b:
        if str(dob_a).strip() != str(dob_b).strip():
            return "FORMAT_DIFFERENCE", f"Dates represent the same DOB ({parsed_a.isoformat()}) in different formats."
        return "EXACT", "Dates of birth match exactly."
    return "MISMATCH", f"Date of birth mismatch: {parsed_a.isoformat()} vs {parsed_b.isoformat()}."


def normalize_text_token(value: str | None) -> str:
    if not value:
        return ""
    return re.sub(r"[^a-z0-9\s]", " ", value.lower()).strip()


def compare_addresses(addr_a: str, addr_b: str) -> tuple[str, float, str]:
    """Compare two addresses gently (since students often have hostel/college vs home addresses)."""
    norm_a = " ".join(normalize_text_token(addr_a).split())
    norm_b = " ".join(normalize_text_token(addr_b).split())
    if not norm_a or not norm_b:
        return "UNKNOWN", 0.0, "Incomplete address text."
    score = round(float(fuzz.token_set_ratio(norm_a, norm_b)), 2)
    if score >= 78.0:
        return "MATCH", score, "Addresses are consistent."
    return (
        "DIFFERENT",
        score,
        "Address details differ across records. Note: temporary/college address differences are common and may be valid.",
    )

