"""Configurable document category registry and metadata."""

from dataclasses import dataclass, field

from app.core.constants import DocumentCategory


@dataclass(frozen=True)
class DocumentCategorySpec:
    category: DocumentCategory
    display_name: str
    description: str
    requires_ocr: bool = True
    has_expiry: bool = False
    expiring_soon_days: int = 30
    expected_fields: tuple[str, ...] = ()
    sensitive_fields: tuple[str, ...] = ()
    keywords: tuple[str, ...] = field(default_factory=tuple)


DOCUMENT_CATEGORY_REGISTRY: dict[DocumentCategory, DocumentCategorySpec] = {
    DocumentCategory.AADHAAR_CARD: DocumentCategorySpec(
        category=DocumentCategory.AADHAAR_CARD,
        display_name="Aadhaar Card",
        description="Unique Identification Authority of India identity card.",
        expected_fields=("full_name", "date_of_birth", "address", "aadhaar_number"),
        sensitive_fields=("aadhaar_number",),
        keywords=("aadhaar", "uidai", "unique identification", "government of india"),
    ),
    DocumentCategory.PAN_CARD: DocumentCategorySpec(
        category=DocumentCategory.PAN_CARD,
        display_name="PAN Card",
        description="Permanent Account Number card issued by Income Tax Department.",
        expected_fields=("full_name", "father_name", "date_of_birth", "pan_number"),
        sensitive_fields=("pan_number",),
        keywords=("income tax department", "permanent account number", "pan"),
    ),
    DocumentCategory.CASTE_CERTIFICATE: DocumentCategorySpec(
        category=DocumentCategory.CASTE_CERTIFICATE,
        display_name="Caste Certificate",
        description="Competent authority certificate specifying caste/reserved category.",
        expected_fields=("full_name", "father_name", "caste_category", "certificate_number", "issue_date", "district"),
        keywords=("caste certificate", "jati pramanpatra", "scheduled caste", "obc", "vjnt", "sbc", "sc", "st", "tahsildar", "sub divisional"),
    ),
    DocumentCategory.INCOME_CERTIFICATE: DocumentCategorySpec(
        category=DocumentCategory.INCOME_CERTIFICATE,
        display_name="Income Certificate",
        description="Annual family income certificate issued by revenue authority.",
        has_expiry=True,
        expected_fields=("full_name", "income_amount", "certificate_number", "issue_date", "expiry_date", "district"),
        keywords=("income certificate", "utpannacha dakhla", "annual income", "rupees", "tahsildar"),
    ),
    DocumentCategory.NON_CREAMY_LAYER_CERTIFICATE: DocumentCategorySpec(
        category=DocumentCategory.NON_CREAMY_LAYER_CERTIFICATE,
        display_name="Non-Creamy Layer Certificate",
        description="Non-Creamy Layer status certificate for OBC/VJNT/SBC categories.",
        has_expiry=True,
        expected_fields=("full_name", "father_name", "caste_category", "certificate_number", "issue_date", "expiry_date"),
        keywords=("non-creamy layer", "non creamy layer", "creamy layer"),
    ),
    DocumentCategory.DOMICILE_CERTIFICATE: DocumentCategorySpec(
        category=DocumentCategory.DOMICILE_CERTIFICATE,
        display_name="Domicile Certificate",
        description="Maharashtra state domicile/residence certificate.",
        expected_fields=("full_name", "address", "district", "state", "certificate_number", "issue_date"),
        keywords=("domicile", "adhivas", "resident of maharashtra", "age nationality and domicile"),
    ),
    DocumentCategory.NATIONALITY_CERTIFICATE: DocumentCategorySpec(
        category=DocumentCategory.NATIONALITY_CERTIFICATE,
        display_name="Nationality Certificate",
        description="Certificate of Indian nationality.",
        expected_fields=("full_name", "certificate_number", "issue_date"),
        keywords=("nationality", "citizen of india", "rashtriyatva"),
    ),
    DocumentCategory.BIRTH_CERTIFICATE: DocumentCategorySpec(
        category=DocumentCategory.BIRTH_CERTIFICATE,
        display_name="Birth Certificate",
        description="Municipal/Gram Panchayat birth registration certificate.",
        expected_fields=("full_name", "date_of_birth", "father_name", "mother_name", "registration_number"),
        keywords=("birth certificate", "janma dakhla", "place of birth", "registration of birth"),
    ),
    DocumentCategory.SSC_MARKSHEET: DocumentCategorySpec(
        category=DocumentCategory.SSC_MARKSHEET,
        display_name="SSC Marksheet (10th)",
        description="Secondary School Certificate marksheet.",
        expected_fields=("full_name", "mother_name", "date_of_birth", "roll_number", "marks", "percentage", "academic_year"),
        keywords=("secondary school certificate", "ssc", "10th", "maharashtra state board", "seat no"),
    ),
    DocumentCategory.HSC_MARKSHEET: DocumentCategorySpec(
        category=DocumentCategory.HSC_MARKSHEET,
        display_name="HSC Marksheet (12th)",
        description="Higher Secondary Certificate marksheet.",
        expected_fields=("full_name", "mother_name", "roll_number", "marks", "percentage", "academic_year"),
        keywords=("higher secondary certificate", "hsc", "12th", "maharashtra state board", "seat no"),
    ),
    DocumentCategory.COLLEGE_ADMISSION_RECEIPT: DocumentCategorySpec(
        category=DocumentCategory.COLLEGE_ADMISSION_RECEIPT,
        display_name="College Admission Receipt",
        description="Current academic year admission confirmation or CAP allotment receipt.",
        expected_fields=("full_name", "institution", "course", "academic_year", "registration_number"),
        keywords=("admission", "allotment", "cap", "institute", "course", "academic year"),
    ),
    DocumentCategory.BONAFIDE_CERTIFICATE: DocumentCategorySpec(
        category=DocumentCategory.BONAFIDE_CERTIFICATE,
        display_name="Bonafide Certificate",
        description="Bonafide student certificate issued by current college/institution.",
        has_expiry=True,
        expected_fields=("full_name", "institution", "course", "academic_year", "issue_date"),
        keywords=("bonafide", "bonafide certificate", "this is to certify that", "regular student"),
    ),
    DocumentCategory.FEE_RECEIPT: DocumentCategorySpec(
        category=DocumentCategory.FEE_RECEIPT,
        display_name="Fee Receipt",
        description="Official tuition/college fee payment receipt.",
        expected_fields=("full_name", "institution", "course", "academic_year", "issue_date"),
        keywords=("fee receipt", "tuition fee", "receipt no", "paid", "challan"),
    ),
    DocumentCategory.BANK_PASSBOOK: DocumentCategorySpec(
        category=DocumentCategory.BANK_PASSBOOK,
        display_name="Bank Passbook",
        description="Front page of student bank passbook or cancelled cheque.",
        expected_fields=("full_name", "bank_name", "ifsc_code", "bank_account_number"),
        sensitive_fields=("bank_account_number",),
        keywords=("ifsc", "account no", "passbook", "branch", "bank"),
    ),
    DocumentCategory.DISABILITY_CERTIFICATE: DocumentCategorySpec(
        category=DocumentCategory.DISABILITY_CERTIFICATE,
        display_name="Disability Certificate",
        description="UDID or medical board disability certificate.",
        has_expiry=True,
        expected_fields=("full_name", "certificate_number", "issue_date", "expiry_date"),
        keywords=("disability", "udid", "persons with disabilities", "percentage of disability"),
    ),
    DocumentCategory.PASSPORT_PHOTOGRAPH: DocumentCategorySpec(
        category=DocumentCategory.PASSPORT_PHOTOGRAPH,
        display_name="Passport Photograph",
        description="Recent passport-size photograph of the applicant.",
        requires_ocr=False,
        keywords=(),
    ),
    DocumentCategory.SIGNATURE: DocumentCategorySpec(
        category=DocumentCategory.SIGNATURE,
        display_name="Signature",
        description="Scanned specimen signature of the applicant.",
        requires_ocr=False,
        keywords=(),
    ),
    DocumentCategory.OTHER: DocumentCategorySpec(
        category=DocumentCategory.OTHER,
        display_name="Other Document",
        description="Supporting document not listed in predefined categories.",
        expected_fields=("full_name",),
        keywords=(),
    ),
}


def get_category_spec(category: str | DocumentCategory) -> DocumentCategorySpec:
    """Return registry metadata for a document category."""
    try:
        cat_enum = category if isinstance(category, DocumentCategory) else DocumentCategory(category)
    except ValueError:
        cat_enum = DocumentCategory.OTHER
    return DOCUMENT_CATEGORY_REGISTRY[cat_enum]

