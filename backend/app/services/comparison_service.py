"""Cross-document comparison engine for names, DOB, addresses, categories, and academics."""

from dataclasses import dataclass, field
from typing import Any

from app.core.constants import IssueCategory, IssueSeverity
from app.models.document import Document
from app.models.student_profile import StudentProfile
from app.models.user import User
from app.rules.comparison_rules import (
    compare_addresses,
    compare_dates_of_birth,
    compare_names,
    normalize_text_token,
)
from app.rules.document_rules import get_category_spec


@dataclass
class DetectedIssueDraft:
    category: IssueCategory
    severity: IssueSeverity
    title: str
    description: str
    affected_document_ids: list[str]
    affected_fields: list[str]
    detected_value: str | None
    expected_value: str | None
    suggestion: str
    confidence: float
    manual_review_recommended: bool = False


@dataclass
class ComparisonSummaryResult:
    issues: list[DetectedIssueDraft] = field(default_factory=list)
    name_status: str = "NOT_CHECKED"
    dob_status: str = "NOT_CHECKED"
    address_status: str = "NOT_CHECKED"
    category_status: str = "NOT_CHECKED"
    academic_status: str = "NOT_CHECKED"
    details: dict[str, Any] = field(default_factory=dict)


def _get_field_value(doc: Document, field_name: str) -> tuple[str | None, float]:
    extracted = doc.extracted_data or {}
    fields = extracted.get("fields") or {}
    entry = fields.get(field_name)
    if isinstance(entry, dict) and entry.get("value") not in (None, ""):
        return str(entry["value"]), float(entry.get("confidence", doc.ocr_confidence or 70.0))
    return None, 0.0


class ComparisonService:
    """Compares extracted document fields against each other and the student profile."""

    def compare(
        self,
        user: User,
        profile: StudentProfile | None,
        documents: list[Document],
    ) -> ComparisonSummaryResult:
        result = ComparisonSummaryResult()
        self._compare_names(user, documents, result)
        self._compare_dobs(profile, documents, result)
        self._compare_addresses(profile, documents, result)
        self._compare_categories(profile, documents, result)
        self._compare_academics(profile, documents, result)
        return result

    def _compare_names(
        self,
        user: User,
        documents: list[Document],
        result: ComparisonSummaryResult,
    ) -> None:
        sources: list[tuple[str, str, str, float]] = []
        if user.full_name:
            sources.append(("profile", "Student Profile", user.full_name, 100.0))
        for doc in documents:
            val, conf = _get_field_value(doc, "full_name")
            if val:
                spec = get_category_spec(doc.category)
                sources.append((str(doc.id), spec.display_name, val, conf))

        if len(sources) < 2:
            result.name_status = "INSUFFICIENT_DATA"
            return

        anchor_id, anchor_label, anchor_val, _ = sources[0]
        all_exact = True
        comparisons: list[dict[str, Any]] = []

        for doc_id, label, val, conf in sources[1:]:
            cmp_res = compare_names(anchor_val, val)
            comparisons.append(
                {
                    "source_a": anchor_label,
                    "source_b": label,
                    "status": cmp_res.status,
                    "similarity": cmp_res.similarity,
                }
            )
            if cmp_res.status == "EXACT":
                continue

            all_exact = False
            affected_docs = [d for d in (anchor_id, doc_id) if d != "profile"]
            if cmp_res.status == "MINOR_VARIATION":
                result.issues.append(
                    DetectedIssueDraft(
                        category=IssueCategory.NAME_MISMATCH,
                        severity=IssueSeverity.MEDIUM,
                        title=f"Minor name variation between {anchor_label} and {label}",
                        description=(
                            f"{cmp_res.explanation} Found '{val}' in {label} compared to '{anchor_val}' in {anchor_label}."
                        ),
                        affected_document_ids=affected_docs,
                        affected_fields=["full_name"],
                        detected_value=val,
                        expected_value=anchor_val,
                        suggestion=(
                            "Minor variations (such as middle name omissions, initials, or transliteration) "
                            "are flagged for review. Confirm whether MahaDBT requires an exact match or gazette/affidavit."
                        ),
                        confidence=round(min(conf, 90.0) / 100.0, 2),
                        manual_review_recommended=True,
                    )
                )
            else:
                result.issues.append(
                    DetectedIssueDraft(
                        category=IssueCategory.NAME_MISMATCH,
                        severity=IssueSeverity.CRITICAL,
                        title=f"Major name mismatch between {anchor_label} and {label}",
                        description=(
                            f"{cmp_res.explanation} Found '{val}' in {label} vs '{anchor_val}' in {anchor_label}."
                        ),
                        affected_document_ids=affected_docs,
                        affected_fields=["full_name"],
                        detected_value=val,
                        expected_value=anchor_val,
                        suggestion=(
                            "Check whether the uploaded document belongs to the applicant or requires name correction "
                            "before submitting on MahaDBT."
                        ),
                        confidence=round(min(conf, 95.0) / 100.0, 2),
                        manual_review_recommended=True,
                    )
                )

        if any(c["status"] == "MAJOR_MISMATCH" for c in comparisons):
            result.name_status = "MISMATCH"
        elif not all_exact:
            result.name_status = "MINOR_VARIATIONS"
        else:
            result.name_status = "MATCH"
        result.details["name_comparisons"] = comparisons

    def _compare_dobs(
        self,
        profile: StudentProfile | None,
        documents: list[Document],
        result: ComparisonSummaryResult,
    ) -> None:
        sources: list[tuple[str, str, str]] = []
        if profile and profile.date_of_birth:
            sources.append(("profile", "Student Profile", profile.date_of_birth.isoformat()))
        for doc in documents:
            val, _ = _get_field_value(doc, "date_of_birth")
            if val:
                spec = get_category_spec(doc.category)
                sources.append((str(doc.id), spec.display_name, val))

        if len(sources) < 2:
            result.dob_status = "INSUFFICIENT_DATA"
            return

        anchor_id, anchor_label, anchor_val = sources[0]
        mismatched = False
        format_diffs = False
        for doc_id, label, val in sources[1:]:
            status, explanation = compare_dates_of_birth(anchor_val, val)
            if status == "MISMATCH":
                mismatched = True
                affected_docs = [d for d in (anchor_id, doc_id) if d != "profile"]
                result.issues.append(
                    DetectedIssueDraft(
                        category=IssueCategory.DOB_MISMATCH,
                        severity=IssueSeverity.CRITICAL,
                        title=f"Date of birth mismatch between {anchor_label} and {label}",
                        description=explanation,
                        affected_document_ids=affected_docs,
                        affected_fields=["date_of_birth"],
                        detected_value=val,
                        expected_value=anchor_val,
                        suggestion="Ensure the date of birth matches across Aadhaar, SSC marksheet, and your profile.",
                        confidence=0.92,
                        manual_review_recommended=True,
                    )
                )
            elif status == "FORMAT_DIFFERENCE":
                format_diffs = True

        if mismatched:
            result.dob_status = "MISMATCH"
        elif format_diffs:
            result.dob_status = "MATCH_WITH_FORMAT_DIFFERENCES"
        else:
            result.dob_status = "MATCH"

    def _compare_addresses(
        self,
        profile: StudentProfile | None,
        documents: list[Document],
        result: ComparisonSummaryResult,
    ) -> None:
        addr_sources: list[tuple[str, str, str]] = []
        if profile and any([profile.district, profile.taluka, profile.village_city, profile.state]):
            parts = [p for p in [profile.village_city, profile.taluka, profile.district, profile.state] if p]
            addr_sources.append(("profile", "Student Profile", ", ".join(parts)))

        for doc in documents:
            addr_val, _ = _get_field_value(doc, "address")
            dist_val, _ = _get_field_value(doc, "district")
            combined = ", ".join(p for p in [addr_val, dist_val] if p)
            if combined:
                spec = get_category_spec(doc.category)
                addr_sources.append((str(doc.id), spec.display_name, combined))

        if len(addr_sources) < 2:
            result.address_status = "INSUFFICIENT_DATA"
            return

        anchor_id, anchor_label, anchor_val = addr_sources[0]
        diff_found = False
        for doc_id, label, val in addr_sources[1:]:
            status, score, msg = compare_addresses(anchor_val, val)
            if status == "DIFFERENT":
                diff_found = True
                affected_docs = [d for d in (anchor_id, doc_id) if d != "profile"]
                result.issues.append(
                    DetectedIssueDraft(
                        category=IssueCategory.ADDRESS_MISMATCH,
                        severity=IssueSeverity.LOW,
                        title=f"Address differs between {anchor_label} and {label}",
                        description=f"{msg} (similarity {score}%).",
                        affected_document_ids=affected_docs,
                        affected_fields=["address", "district"],
                        detected_value=val,
                        expected_value=anchor_val,
                        suggestion=(
                            "Verify whether the difference reflects a temporary hostel/college address vs permanent home address."
                        ),
                        confidence=0.7,
                        manual_review_recommended=True,
                    )
                )
        result.address_status = "DIFFERENT" if diff_found else "MATCH"

    def _compare_categories(
        self,
        profile: StudentProfile | None,
        documents: list[Document],
        result: ComparisonSummaryResult,
    ) -> None:
        if not profile or not profile.student_category:
            result.category_status = "INSUFFICIENT_DATA"
            return

        profile_cat = normalize_text_token(profile.student_category)
        mismatch_found = False
        checked = False

        for doc in documents:
            if doc.category not in {"caste_certificate", "non_creamy_layer_certificate"}:
                continue
            doc_cat, conf = _get_field_value(doc, "caste_category")
            if not doc_cat:
                continue
            checked = True
            norm_doc_cat = normalize_text_token(doc_cat)
            if profile_cat not in norm_doc_cat and norm_doc_cat not in profile_cat:
                mismatch_found = True
                spec = get_category_spec(doc.category)
                result.issues.append(
                    DetectedIssueDraft(
                        category=IssueCategory.CATEGORY_MISMATCH,
                        severity=IssueSeverity.HIGH,
                        title=f"Category mismatch in {spec.display_name}",
                        description=(
                            f"Profile specifies category '{profile.student_category}', while {spec.display_name} "
                            f"mentions '{doc_cat}'."
                        ),
                        affected_document_ids=[str(doc.id)],
                        affected_fields=["caste_category", "student_category"],
                        detected_value=doc_cat,
                        expected_value=profile.student_category,
                        suggestion="Ensure your selected student category matches your official Caste/NCL certificate.",
                        confidence=round(min(conf, 90.0) / 100.0, 2),
                        manual_review_recommended=True,
                    )
                )

        if not checked:
            result.category_status = "INSUFFICIENT_DATA"
        else:
            result.category_status = "MISMATCH" if mismatch_found else "MATCH"

    def _compare_academics(
        self,
        profile: StudentProfile | None,
        documents: list[Document],
        result: ComparisonSummaryResult,
    ) -> None:
        if not profile:
            result.academic_status = "INSUFFICIENT_DATA"
            return

        mismatch_found = False
        checked = False
        for doc in documents:
            if doc.category not in {"college_admission_receipt", "bonafide_certificate", "fee_receipt"}:
                continue
            inst, _ = _get_field_value(doc, "institution")
            if inst and profile.college_name:
                checked = True
                status, score, _ = compare_addresses(profile.college_name, inst)
                if status == "DIFFERENT" and score < 55.0:
                    mismatch_found = True
                    spec = get_category_spec(doc.category)
                    result.issues.append(
                        DetectedIssueDraft(
                            category=IssueCategory.ACADEMIC_INFORMATION_MISMATCH,
                            severity=IssueSeverity.MEDIUM,
                            title=f"Institution name differs in {spec.display_name}",
                            description=(
                                f"Profile college '{profile.college_name}' differs from '{inst}' extracted from {spec.display_name}."
                            ),
                            affected_document_ids=[str(doc.id)],
                            affected_fields=["institution", "college_name"],
                            detected_value=inst,
                            expected_value=profile.college_name,
                            suggestion="Verify your current college name in your profile matches your bonafide/admission receipt.",
                            confidence=0.75,
                            manual_review_recommended=True,
                        )
                    )
        result.academic_status = (
            "INSUFFICIENT_DATA" if not checked else ("MISMATCH" if mismatch_found else "MATCH")
        )

