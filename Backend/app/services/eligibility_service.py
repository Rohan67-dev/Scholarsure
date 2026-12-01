"""Scholarship eligibility and missing-document evaluation service."""

from dataclasses import dataclass, field
from typing import Any

from app.core.constants import DomicileStatus, IssueCategory, IssueSeverity
from app.models.document import Document
from app.models.scholarship_scheme import ScholarshipScheme
from app.models.student_profile import StudentProfile
from app.rules.document_rules import get_category_spec
from app.services.comparison_service import DetectedIssueDraft


@dataclass
class EligibilityResult:
    issues: list[DetectedIssueDraft] = field(default_factory=list)
    missing_documents: list[dict[str, Any]] = field(default_factory=list)
    checked_categories: list[str] = field(default_factory=list)


class EligibilityService:
    """Evaluates document completeness and configurable scheme eligibility rules."""

    def evaluate(
        self,
        profile: StudentProfile | None,
        documents: list[Document],
        scheme: ScholarshipScheme | None,
    ) -> EligibilityResult:
        res = EligibilityResult()
        docs_by_category: dict[str, list[Document]] = {}
        for doc in documents:
            docs_by_category.setdefault(doc.category, []).append(doc)
        res.checked_categories = sorted(docs_by_category.keys())

        if scheme is None:
            return res

        # 1. Missing required documents
        for req_cat in scheme.required_documents or []:
            if req_cat not in docs_by_category:
                spec = get_category_spec(req_cat)
                res.missing_documents.append(
                    {
                        "category": req_cat,
                        "display_name": spec.display_name,
                        "required": True,
                    }
                )
                res.issues.append(
                    DetectedIssueDraft(
                        category=IssueCategory.MISSING_DOCUMENT,
                        severity=IssueSeverity.HIGH,
                        title=f"Missing required document: {spec.display_name}",
                        description=(
                            f"The selected rule set '{scheme.name}' lists {spec.display_name} as required, "
                            "but no document in this category has been uploaded."
                        ),
                        affected_document_ids=[],
                        affected_fields=["category"],
                        detected_value=None,
                        expected_value=req_cat,
                        suggestion=f"Upload a clear PDF or image of your {spec.display_name}.",
                        confidence=1.0,
                        manual_review_recommended=False,
                    )
                )

        rules = scheme.eligibility_rules or {}

        # 2. Maharashtra domicile check
        if rules.get("requires_maharashtra_domicile"):
            if profile is None or profile.domicile_status == DomicileStatus.UNKNOWN.value:
                res.issues.append(
                    DetectedIssueDraft(
                        category=IssueCategory.ELIGIBILITY_WARNING,
                        severity=IssueSeverity.MEDIUM,
                        title="Maharashtra domicile status not confirmed in profile",
                        description="This rule set requires Maharashtra domicile, but your profile domicile status is currently UNKNOWN.",
                        affected_document_ids=[],
                        affected_fields=["domicile_status"],
                        detected_value=profile.domicile_status if profile else None,
                        expected_value=DomicileStatus.MAHARASHTRA.value,
                        suggestion="Update your Maharashtra domicile status in your student profile and upload a Domicile Certificate.",
                        confidence=1.0,
                        manual_review_recommended=True,
                    )
                )
            elif profile.domicile_status != DomicileStatus.MAHARASHTRA.value:
                res.issues.append(
                    DetectedIssueDraft(
                        category=IssueCategory.ELIGIBILITY_WARNING,
                        severity=IssueSeverity.HIGH,
                        title="Domicile status may not meet scheme requirement",
                        description=(
                            f"Your profile indicates domicile status '{profile.domicile_status}', "
                            "whereas this illustrative scheme rule expects Maharashtra domicile."
                        ),
                        affected_document_ids=[],
                        affected_fields=["domicile_status"],
                        detected_value=profile.domicile_status,
                        expected_value=DomicileStatus.MAHARASHTRA.value,
                        suggestion="Confirm official domicile eligibility guidelines on MahaDBT.",
                        confidence=1.0,
                        manual_review_recommended=True,
                    )
                )

        # 3. Student category check
        eligible_cats = [c.upper() for c in rules.get("eligible_categories", []) if isinstance(c, str)]
        if eligible_cats:
            if profile is None or not profile.student_category:
                res.issues.append(
                    DetectedIssueDraft(
                        category=IssueCategory.ELIGIBILITY_WARNING,
                        severity=IssueSeverity.MEDIUM,
                        title="Student category missing in profile",
                        description=f"This rule set targets categories {', '.join(eligible_cats)}, but your profile category is not set.",
                        affected_document_ids=[],
                        affected_fields=["student_category"],
                        detected_value=None,
                        expected_value=", ".join(eligible_cats),
                        suggestion="Set your student category in your profile.",
                        confidence=1.0,
                        manual_review_recommended=True,
                    )
                )
            elif profile.student_category.upper() not in eligible_cats:
                res.issues.append(
                    DetectedIssueDraft(
                        category=IssueCategory.ELIGIBILITY_WARNING,
                        severity=IssueSeverity.HIGH,
                        title="Student category outside illustrative scheme target",
                        description=(
                            f"Profile category '{profile.student_category}' is outside the configured demo target categories "
                            f"({', '.join(eligible_cats)})."
                        ),
                        affected_document_ids=[],
                        affected_fields=["student_category"],
                        detected_value=profile.student_category,
                        expected_value=", ".join(eligible_cats),
                        suggestion="Check whether another scholarship scheme better matches your category.",
                        confidence=1.0,
                        manual_review_recommended=True,
                    )
                )

        # 4. Annual income ceiling check
        max_income = rules.get("max_annual_income")
        if max_income is not None:
            income_val: float | None = None
            income_doc_ids: list[str] = []
            for inc_doc in docs_by_category.get("income_certificate", []):
                fields = (inc_doc.extracted_data or {}).get("fields") or {}
                amt = (fields.get("income_amount") or {}).get("value")
                if isinstance(amt, (int, float)):
                    income_val = float(amt)
                    income_doc_ids.append(str(inc_doc.id))
                    break

            if income_val is None and profile and isinstance(profile.scholarship_info, dict):
                decl = profile.scholarship_info.get("declared_annual_income")
                if isinstance(decl, (int, float)):
                    income_val = float(decl)

            if income_val is not None and income_val > float(max_income):
                res.issues.append(
                    DetectedIssueDraft(
                        category=IssueCategory.INCOME_LIMIT_WARNING,
                        severity=IssueSeverity.HIGH,
                        title="Annual income exceeds illustrative scheme threshold",
                        description=(
                            f"Detected annual family income (INR {income_val:,.0f}) exceeds the illustrative "
                            f"DEMO_RULES limit of INR {float(max_income):,.0f}."
                        ),
                        affected_document_ids=income_doc_ids,
                        affected_fields=["income_amount"],
                        detected_value=str(income_val),
                        expected_value=f"<= {max_income}",
                        suggestion="Verify the official annual income ceiling for this scheme on MahaDBT.",
                        confidence=0.9,
                        manual_review_recommended=True,
                    )
                )

        # 5. Minimum previous academic percentage check
        min_pct = rules.get("min_previous_percentage")
        if min_pct is not None and profile and isinstance(profile.scholarship_info, dict):
            prev_pct = profile.scholarship_info.get("previous_year_percentage")
            if isinstance(prev_pct, (int, float)) and float(prev_pct) < float(min_pct):
                res.issues.append(
                    DetectedIssueDraft(
                        category=IssueCategory.ELIGIBILITY_WARNING,
                        severity=IssueSeverity.MEDIUM,
                        title="Previous percentage below illustrative threshold",
                        description=(
                            f"Declared previous percentage ({prev_pct}%) is below the illustrative "
                            f"DEMO_RULES threshold ({min_pct}%)."
                        ),
                        affected_document_ids=[],
                        affected_fields=["previous_year_percentage"],
                        detected_value=str(prev_pct),
                        expected_value=f">= {min_pct}",
                        suggestion="Confirm minimum academic percentage rules on the official MahaDBT portal.",
                        confidence=0.95,
                        manual_review_recommended=True,
                    )
                )

        return res

