"""Configurable Maharashtra scholarship demo rules (explicitly marked DEMO_RULES)."""

from datetime import date
from typing import Any

from app.core.constants import DocumentCategory, StudentCategory


DEMO_RULES_VERSION = "1.0.0-demo"
DEMO_SOURCE_NOTE = (
    "DEMO_RULES (Illustrative Only): Sample rule configuration for pre-submission readiness checks. "
    "Not an authoritative or live government database. Verify official MahaDBT guidelines."
)


DEMO_RULES: list[dict[str, Any]] = [
    {
        "scheme_code": "DEMO_GENERAL_READINESS",
        "name": "General Maharashtra Student Document Readiness (Demo)",
        "description": (
            "Baseline pre-submission check for common identity, domicile, academic, and bank documents "
            "frequently requested on Maharashtra scholarship portals. Marked as DEMO_RULES."
        ),
        "required_documents": [
            DocumentCategory.AADHAAR_CARD.value,
            DocumentCategory.DOMICILE_CERTIFICATE.value,
            DocumentCategory.SSC_MARKSHEET.value,
            DocumentCategory.BONAFIDE_CERTIFICATE.value,
            DocumentCategory.BANK_PASSBOOK.value,
        ],
        "optional_documents": [
            DocumentCategory.INCOME_CERTIFICATE.value,
            DocumentCategory.HSC_MARKSHEET.value,
            DocumentCategory.FEE_RECEIPT.value,
            DocumentCategory.PASSPORT_PHOTOGRAPH.value,
        ],
        "eligibility_rules": {
            "requires_maharashtra_domicile": True,
            "eligible_categories": [],
            "max_annual_income": None,
            "min_previous_percentage": None,
            "notes": "Illustrative baseline checklist; does not guarantee scheme eligibility.",
        },
        "version": DEMO_RULES_VERSION,
        "effective_date": date(2026, 1, 1),
        "source_reference": DEMO_SOURCE_NOTE,
        "is_demo": True,
    },
    {
        "scheme_code": "DEMO_POST_MATRIC_OBC",
        "name": "Post-Matric OBC/VJNT/SBC Scholarship Check (Demo)",
        "description": (
            "Illustrative verification rule set inspired by Maharashtra post-matric OBC/VJNT/SBC workflows. "
            "DEMO_RULES — verify exact thresholds on MahaDBT."
        ),
        "required_documents": [
            DocumentCategory.AADHAAR_CARD.value,
            DocumentCategory.DOMICILE_CERTIFICATE.value,
            DocumentCategory.CASTE_CERTIFICATE.value,
            DocumentCategory.INCOME_CERTIFICATE.value,
            DocumentCategory.NON_CREAMY_LAYER_CERTIFICATE.value,
            DocumentCategory.SSC_MARKSHEET.value,
            DocumentCategory.COLLEGE_ADMISSION_RECEIPT.value,
            DocumentCategory.BANK_PASSBOOK.value,
        ],
        "optional_documents": [
            DocumentCategory.HSC_MARKSHEET.value,
            DocumentCategory.BONAFIDE_CERTIFICATE.value,
            DocumentCategory.FEE_RECEIPT.value,
        ],
        "eligibility_rules": {
            "requires_maharashtra_domicile": True,
            "eligible_categories": [
                StudentCategory.OBC.value,
                StudentCategory.VJNT.value,
                StudentCategory.SBC.value,
                StudentCategory.SEBC.value,
            ],
            "max_annual_income": 800000,
            "min_previous_percentage": None,
            "notes": "Illustrative income cap & Non-Creamy Layer check for demo purposes.",
        },
        "version": DEMO_RULES_VERSION,
        "effective_date": date(2026, 1, 1),
        "source_reference": DEMO_SOURCE_NOTE,
        "is_demo": True,
    },
    {
        "scheme_code": "DEMO_POST_MATRIC_SC_ST",
        "name": "Post-Matric SC/ST Scholarship Check (Demo)",
        "description": (
            "Illustrative verification rule set for SC/ST post-matric document readiness. "
            "DEMO_RULES — confirm official MahaDBT circular before submission."
        ),
        "required_documents": [
            DocumentCategory.AADHAAR_CARD.value,
            DocumentCategory.DOMICILE_CERTIFICATE.value,
            DocumentCategory.CASTE_CERTIFICATE.value,
            DocumentCategory.INCOME_CERTIFICATE.value,
            DocumentCategory.SSC_MARKSHEET.value,
            DocumentCategory.BONAFIDE_CERTIFICATE.value,
            DocumentCategory.FEE_RECEIPT.value,
            DocumentCategory.BANK_PASSBOOK.value,
        ],
        "optional_documents": [
            DocumentCategory.HSC_MARKSHEET.value,
            DocumentCategory.COLLEGE_ADMISSION_RECEIPT.value,
        ],
        "eligibility_rules": {
            "requires_maharashtra_domicile": True,
            "eligible_categories": [StudentCategory.SC.value, StudentCategory.ST.value],
            "max_annual_income": 250000,
            "min_previous_percentage": None,
            "notes": "Illustrative income threshold for demo verification.",
        },
        "version": DEMO_RULES_VERSION,
        "effective_date": date(2026, 1, 1),
        "source_reference": DEMO_SOURCE_NOTE,
        "is_demo": True,
    },
    {
        "scheme_code": "DEMO_EBC_FEE_ASSISTANCE",
        "name": "Economically Backward Class (EBC) Fee Assistance Check (Demo)",
        "description": (
            "Illustrative verification rule set for Open/EWS/SEBC students applying for tuition fee assistance. "
            "DEMO_RULES — verify official scheme rules."
        ),
        "required_documents": [
            DocumentCategory.AADHAAR_CARD.value,
            DocumentCategory.DOMICILE_CERTIFICATE.value,
            DocumentCategory.INCOME_CERTIFICATE.value,
            DocumentCategory.SSC_MARKSHEET.value,
            DocumentCategory.HSC_MARKSHEET.value,
            DocumentCategory.COLLEGE_ADMISSION_RECEIPT.value,
            DocumentCategory.FEE_RECEIPT.value,
            DocumentCategory.BANK_PASSBOOK.value,
        ],
        "optional_documents": [
            DocumentCategory.BONAFIDE_CERTIFICATE.value,
            DocumentCategory.NATIONALITY_CERTIFICATE.value,
        ],
        "eligibility_rules": {
            "requires_maharashtra_domicile": True,
            "eligible_categories": [
                StudentCategory.OPEN.value,
                StudentCategory.EWS.value,
                StudentCategory.SEBC.value,
            ],
            "max_annual_income": 800000,
            "min_previous_percentage": 50.0,
            "notes": "Illustrative eligibility threshold for demo verification.",
        },
        "version": DEMO_RULES_VERSION,
        "effective_date": date(2026, 1, 1),
        "source_reference": DEMO_SOURCE_NOTE,
        "is_demo": True,
    },
]

