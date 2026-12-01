"""Application-wide constants, enums, and configurable registries."""

from enum import StrEnum


OFFICIAL_DISCLAIMER = (
    "ScholarSure is an independent assistance and pre-submission verification tool. "
    "It is NOT an official Maharashtra Government or MahaDBT verification system and does NOT "
    "guarantee scholarship eligibility or approval. Always verify final requirements on the "
    "official MahaDBT portal."
)


class AccountStatus(StrEnum):
    ACTIVE = "ACTIVE"
    INACTIVE = "INACTIVE"
    SUSPENDED = "SUSPENDED"


class DocumentCategory(StrEnum):
    AADHAAR_CARD = "aadhaar_card"
    PAN_CARD = "pan_card"
    CASTE_CERTIFICATE = "caste_certificate"
    INCOME_CERTIFICATE = "income_certificate"
    NON_CREAMY_LAYER_CERTIFICATE = "non_creamy_layer_certificate"
    DOMICILE_CERTIFICATE = "domicile_certificate"
    NATIONALITY_CERTIFICATE = "nationality_certificate"
    BIRTH_CERTIFICATE = "birth_certificate"
    SSC_MARKSHEET = "ssc_marksheet"
    HSC_MARKSHEET = "hsc_marksheet"
    COLLEGE_ADMISSION_RECEIPT = "college_admission_receipt"
    BONAFIDE_CERTIFICATE = "bonafide_certificate"
    FEE_RECEIPT = "fee_receipt"
    BANK_PASSBOOK = "bank_passbook"
    DISABILITY_CERTIFICATE = "disability_certificate"
    PASSPORT_PHOTOGRAPH = "passport_photograph"
    SIGNATURE = "signature"
    OTHER = "other"


class ProcessingStatus(StrEnum):
    UPLOADED = "UPLOADED"
    PROCESSING = "PROCESSING"
    PROCESSED = "PROCESSED"
    FAILED = "FAILED"
    NEEDS_REVIEW = "NEEDS_REVIEW"


class OCRStatus(StrEnum):
    PENDING = "PENDING"
    COMPLETED = "COMPLETED"
    PARTIAL = "PARTIAL"
    FAILED = "FAILED"
    SKIPPED = "SKIPPED"


class DocumentVerificationStatus(StrEnum):
    UNVERIFIED = "UNVERIFIED"
    VERIFIED = "VERIFIED"
    WARNING = "WARNING"
    ISSUE_DETECTED = "ISSUE_DETECTED"


class VerificationStatus(StrEnum):
    READY = "READY"
    READY_WITH_WARNINGS = "READY_WITH_WARNINGS"
    ACTION_REQUIRED = "ACTION_REQUIRED"
    INCOMPLETE = "INCOMPLETE"
    PROCESSING = "PROCESSING"
    FAILED = "FAILED"


class IssueSeverity(StrEnum):
    CRITICAL = "CRITICAL"
    HIGH = "HIGH"
    MEDIUM = "MEDIUM"
    LOW = "LOW"
    INFO = "INFO"


class IssueCategory(StrEnum):
    NAME_MISMATCH = "NAME_MISMATCH"
    DOB_MISMATCH = "DOB_MISMATCH"
    ADDRESS_MISMATCH = "ADDRESS_MISMATCH"
    CATEGORY_MISMATCH = "CATEGORY_MISMATCH"
    EXPIRED_CERTIFICATE = "EXPIRED_CERTIFICATE"
    EXPIRING_CERTIFICATE = "EXPIRING_CERTIFICATE"
    MISSING_DOCUMENT = "MISSING_DOCUMENT"
    LOW_IMAGE_QUALITY = "LOW_IMAGE_QUALITY"
    OCR_UNCERTAIN = "OCR_UNCERTAIN"
    INCOMPLETE_DOCUMENT = "INCOMPLETE_DOCUMENT"
    MISSING_FIELD = "MISSING_FIELD"
    INCOME_LIMIT_WARNING = "INCOME_LIMIT_WARNING"
    ACADEMIC_INFORMATION_MISMATCH = "ACADEMIC_INFORMATION_MISMATCH"
    DOCUMENT_TYPE_MISMATCH = "DOCUMENT_TYPE_MISMATCH"
    ELIGIBILITY_WARNING = "ELIGIBILITY_WARNING"
    MANUAL_REVIEW_REQUIRED = "MANUAL_REVIEW_REQUIRED"


class DomicileStatus(StrEnum):
    MAHARASHTRA = "MAHARASHTRA"
    OUTSIDE_MAHARASHTRA = "OUTSIDE_MAHARASHTRA"
    UNKNOWN = "UNKNOWN"


class StudentCategory(StrEnum):
    OPEN = "OPEN"
    OBC = "OBC"
    SC = "SC"
    ST = "ST"
    VJNT = "VJNT"
    SBC = "SBC"
    SEBC = "SEBC"
    EWS = "EWS"
    MINORITY = "MINORITY"
    OTHER = "OTHER"


ALLOWED_MIME_TYPES: dict[str, set[str]] = {
    "application/pdf": {".pdf"},
    "image/jpeg": {".jpg", ".jpeg"},
    "image/png": {".png"},
}

ALLOWED_EXTENSIONS: set[str] = {".pdf", ".jpg", ".jpeg", ".png"}

