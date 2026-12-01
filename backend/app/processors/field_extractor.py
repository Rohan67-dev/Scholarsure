"""Rule-based structured field extraction and document type detection from OCR text."""

import re
from typing import Any

from app.core.constants import DocumentCategory
from app.rules.document_rules import DOCUMENT_CATEGORY_REGISTRY
from app.utils.date_utils import parse_flexible_date
from app.utils.masking import mask_aadhaar, mask_bank_account, mask_pan, mask_sensitive_text


FIELD_PATTERNS: dict[str, list[re.Pattern[str]]] = {
    "full_name": [
        re.compile(r"(?:full[ \t]*name|applicant[ \t]*name|student[ \t]*name|candidate[ \t]*name|name)[ \t]*[:\-][ \t]*([A-Za-z. \t]{3,80})", re.IGNORECASE),
    ],
    "father_name": [
        re.compile(r"(?:father(?:'s)?[ \t]*name|s/o|d/o)[ \t]*[:\-]?[ \t]*([A-Za-z. \t]{3,80})", re.IGNORECASE),
    ],
    "mother_name": [
        re.compile(r"(?:mother(?:'s)?[ \t]*name)[ \t]*[:\-][ \t]*([A-Za-z. \t]{3,80})", re.IGNORECASE),
    ],
    "date_of_birth": [
        re.compile(r"(?:date[ \t]*of[ \t]*birth|dob|birth[ \t]*date)[ \t]*[:\-][ \t]*([0-9]{1,2}[/\-.][0-9]{1,2}[/\-.][0-9]{2,4}|[0-9]{4}-[0-9]{2}-[0-9]{2}|[0-9]{1,2}[ \t]+[A-Za-z]{3,9}[ \t]+[0-9]{4})", re.IGNORECASE),
    ],
    "certificate_number": [
        re.compile(r"(?:certificate[ \t]*(?:no|number)|cert[ \t]*no|barcode[ \t]*no)[ \t]*[:\-#]?[ \t]*([A-Z0-9/\-]{5,40})", re.IGNORECASE),
    ],
    "issue_date": [
        re.compile(r"(?:issue[ \t]*date|date[ \t]*of[ \t]*issue|issued[ \t]*on|date)[ \t]*[:\-][ \t]*([0-9]{1,2}[/\-.][0-9]{1,2}[/\-.][0-9]{2,4}|[0-9]{4}-[0-9]{2}-[0-9]{2})", re.IGNORECASE),
    ],
    "expiry_date": [
        re.compile(r"(?:valid[ \t]*(?:upto|up[ \t]*to|till|until)|expir(?:y|ation)[ \t]*date)[ \t]*[:\-][ \t]*([0-9]{1,2}[/\-.][0-9]{1,2}[/\-.][0-9]{2,4}|[0-9]{4}-[0-9]{2}-[0-9]{2})", re.IGNORECASE),
    ],
    "address": [
        re.compile(r"(?:address|residential[ \t]*address|permanent[ \t]*address)[ \t]*[:\-][ \t]*([^\r\n]{8,180})", re.IGNORECASE),
    ],
    "district": [
        re.compile(r"(?:district|dist\.?)[ \t]*[:\-][ \t]*([A-Za-z \t]{2,50})", re.IGNORECASE),
    ],
    "taluka": [
        re.compile(r"(?:taluka|tahsil|tehsil)[ \t]*[:\-][ \t]*([A-Za-z \t]{2,50})", re.IGNORECASE),
    ],
    "state": [
        re.compile(r"(?:state)[ \t]*[:\-][ \t]*([A-Za-z \t]{3,40})", re.IGNORECASE),
    ],
    "pin_code": [
        re.compile(r"\b(4[0-4]\d{4})\b"),
    ],
    "caste_category": [
        re.compile(r"(?:category|caste[ \t]*category|caste)[ \t]*[:\-][ \t]*(OBC|SC|ST|VJNT|SBC|SEBC|OPEN|EWS|NT-[A-D]|[A-Za-z \t]{2,40})", re.IGNORECASE),
    ],
    "income_amount": [
        re.compile(r"(?:annual[ \t]*income|total[ \t]*income|income[ \t]*amount)[ \t]*[:\-]?[ \t]*(?:rs\.?|inr|₹)?[ \t]*([0-9,]+(?:\.\d{1,2})?)", re.IGNORECASE),
    ],
    "academic_year": [
        re.compile(r"(?:academic[ \t]*year|session|year)[ \t]*[:\-][ \t]*(20\d{2}[ \t]*[-–/][ \t]*(?:20)?\d{2})", re.IGNORECASE),
    ],
    "institution": [
        re.compile(r"(?:college|institution|institute|school)(?:[ \t]*name)?[ \t]*[:\-][ \t]*([A-Za-z0-9.,& \t\-]{4,120})", re.IGNORECASE),
    ],
    "course": [
        re.compile(r"(?:course|programme|program|degree)[ \t]*[:\-][ \t]*([A-Za-z0-9. \t&\-/]{2,80})", re.IGNORECASE),
    ],
    "marks": [
        re.compile(r"(?:marks[ \t]*obtained|total[ \t]*marks)[ \t]*[:\-][ \t]*([0-9]{1,4}(?:/[0-9]{1,4})?)", re.IGNORECASE),
    ],
    "percentage": [
        re.compile(r"(?:percentage|percent|%)[ \t]*[:\-]?[ \t]*([0-9]{1,3}(?:\.\d{1,2})?)[ \t]*%?", re.IGNORECASE),
    ],
    "roll_number": [
        re.compile(r"(?:seat[ \t]*no|roll[ \t]*no|roll[ \t]*number)[ \t]*[:\-]?[ \t]*([A-Z0-9\-]{4,25})", re.IGNORECASE),
    ],
    "registration_number": [
        re.compile(r"(?:registration[ \t]*no|reg\.?[ \t]*no|prn|application[ \t]*id)[ \t]*[:\-]?[ \t]*([A-Z0-9/\-]{4,30})", re.IGNORECASE),
    ],
    "aadhaar_number": [
        re.compile(r"\b(\d{4}[ \t\-]?\d{4}[ \t\-]?\d{4})\b"),
    ],
    "pan_number": [
        re.compile(r"\b([A-Z]{5}\d{4}[A-Z])\b"),
    ],
    "bank_account_number": [
        re.compile(r"(?:account[ \t]*no|a/c[ \t]*no|acct[ \t]*no)[ \t]*[:\-]?[ \t]*([0-9]{9,18})", re.IGNORECASE),
    ],
    "ifsc_code": [
        re.compile(r"(?:ifsc(?:[ \t]*code)?)[ \t]*[:\-]?[ \t]*([A-Z]{4}0[A-Z0-9]{6})", re.IGNORECASE),
    ],
    "bank_name": [
        re.compile(r"(?:bank[ \t]*name)[ \t]*[:\-][ \t]*([A-Za-z \t&]{3,80})", re.IGNORECASE),
    ],
}


def _clean_extracted_value(field: str, raw: str) -> Any:
    val = " ".join(raw.strip().split())
    if field in {"date_of_birth", "issue_date", "expiry_date"}:
        parsed = parse_flexible_date(val)
        return parsed.isoformat() if parsed else val
    if field == "income_amount":
        digits = val.replace(",", "")
        try:
            return float(digits)
        except ValueError:
            return val
    if field == "percentage":
        try:
            return float(val)
        except ValueError:
            return val
    if field == "aadhaar_number":
        return mask_aadhaar(val)
    if field == "bank_account_number":
        return mask_bank_account(val)
    if field == "pan_number":
        return mask_pan(val)
    if field in {"full_name", "father_name", "mother_name", "district", "taluka", "state"}:
        # Stop at common trailing label tokens if OCR merged lines
        val = re.split(r"\b(?:dob|date|age|gender|address|district|category|income)\b", val, maxsplit=1, flags=re.IGNORECASE)[0].strip(" :,-")
    return val


def detect_document_category(text: str) -> tuple[str | None, float]:
    """Heuristically guess document category from OCR text keywords using whole-word matching."""
    if not text:
        return None, 0.0
    lowered = text.lower()
    best_cat: str | None = None
    best_hits = 0

    for cat, spec in DOCUMENT_CATEGORY_REGISTRY.items():
        if not spec.keywords:
            continue
        hits = sum(1 for kw in spec.keywords if re.search(rf"\b{re.escape(kw)}\b", lowered))
        if hits > best_hits:
            best_hits = hits
            best_cat = cat.value

    if best_hits == 0:
        return None, 0.0
    confidence = round(min(0.95, 0.45 + best_hits * 0.15), 2)
    return best_cat, confidence


def extract_structured_fields(
    pages_text: list[tuple[int, str, float]],
    document_id: str,
    base_confidence: float,
    confidence_threshold: float = 60.0,
) -> dict[str, Any]:
    """Extract normalized structured fields from multi-page OCR/PDF text."""
    fields: dict[str, dict[str, Any]] = {}
    combined_parts: list[str] = []

    for page_num, text, page_conf in pages_text:
        if not text:
            continue
        combined_parts.append(text)
        for field_name, patterns in FIELD_PATTERNS.items():
            if field_name in fields:
                continue
            for pattern in patterns:
                match = pattern.search(text)
                if match:
                    raw_val = match.group(1)
                    cleaned_val = _clean_extracted_value(field_name, raw_val)
                    if cleaned_val in (None, ""):
                        continue
                    field_conf = round(max(0.0, min(100.0, page_conf or base_confidence)), 2)
                    fields[field_name] = {
                        "field": field_name,
                        "value": cleaned_val,
                        "confidence": field_conf,
                        "source_document_id": document_id,
                        "page_number": page_num,
                        "manual_confirmation_required": field_conf < confidence_threshold,
                    }
                    break

    combined_text = "\n".join(combined_parts)
    if "state" not in fields and "maharashtra" in combined_text.lower():
        fields["state"] = {
            "field": "state",
            "value": "Maharashtra",
            "confidence": round(max(65.0, base_confidence), 2),
            "source_document_id": document_id,
            "page_number": 1,
            "manual_confirmation_required": False,
        }

    detected_category, detected_category_conf = detect_document_category(combined_text)
    preview = mask_sensitive_text(combined_text[:500]) if combined_text else ""

    return {
        "fields": fields,
        "detected_category": detected_category,
        "detected_category_confidence": detected_category_conf,
        "page_count": len(pages_text),
        "raw_text_preview": preview,
    }

