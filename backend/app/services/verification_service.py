"""End-to-end verification orchestration, scoring, and history service."""

import math
from datetime import datetime, timezone
from typing import Any
from uuid import UUID

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.constants import (
    OFFICIAL_DISCLAIMER,
    DocumentVerificationStatus,
    IssueCategory,
    IssueSeverity,
    OCRStatus,
    ProcessingStatus,
    VerificationStatus,
)
from app.core.exceptions import NotFoundError, PermissionDeniedError
from app.core.logging import get_logger
from app.models.document import Document
from app.models.scholarship_scheme import ScholarshipScheme
from app.models.user import User
from app.models.verification import Verification
from app.models.verification_issue import VerificationIssue
from app.repositories.document_repository import DocumentRepository
from app.repositories.profile_repository import ProfileRepository
from app.repositories.scheme_repository import SchemeRepository
from app.repositories.verification_repository import VerificationRepository
from app.rules.document_rules import get_category_spec
from app.rules.expiry_rules import evaluate_document_expiry
from app.rules.scholarship_rules import DEMO_RULES_VERSION
from app.schemas.common import PaginatedResult, PaginationMeta
from app.schemas.verification import (
    VerificationDetailResponse,
    VerificationIssueResponse,
    VerificationResponse,
    VerificationRunRequest,
)
from app.services.comparison_service import ComparisonService, DetectedIssueDraft
from app.services.eligibility_service import EligibilityService


logger = get_logger(__name__)


class VerificationService:
    def __init__(self, db: Session) -> None:
        self.db = db
        self.settings = get_settings()
        self.doc_repo = DocumentRepository(db)
        self.profile_repo = ProfileRepository(db)
        self.scheme_repo = SchemeRepository(db)
        self.ver_repo = VerificationRepository(db)
        self.comparison_service = ComparisonService()
        self.eligibility_service = EligibilityService()

    @staticmethod
    def _issue_to_response(issue: VerificationIssue) -> VerificationIssueResponse:
        return VerificationIssueResponse(
            id=issue.id,
            verification_id=issue.verification_id,
            category=issue.category,
            severity=issue.severity,
            title=issue.title,
            description=issue.description,
            affected_document_ids=issue.affected_document_ids or [],
            affected_fields=issue.affected_fields or [],
            detected_value=issue.detected_value,
            expected_value=issue.expected_value,
            suggestion=issue.suggestion,
            confidence=issue.confidence,
            manual_review_recommended=issue.manual_review_recommended,
            resolved=issue.resolved,
            created_at=issue.created_at,
        )

    def _to_response(self, v: Verification) -> VerificationResponse:
        return VerificationResponse(
            id=v.id,
            user_id=v.user_id,
            scheme_id=v.scheme_id,
            status=v.status,
            readiness_score=v.readiness_score,
            rules_version=v.rules_version,
            summary=v.summary,
            created_at=v.created_at,
            completed_at=v.completed_at,
        )

    def _to_detail_response(self, v: Verification) -> VerificationDetailResponse:
        return VerificationDetailResponse(
            id=v.id,
            user_id=v.user_id,
            scheme_id=v.scheme_id,
            status=v.status,
            readiness_score=v.readiness_score,
            rules_version=v.rules_version,
            summary=v.summary,
            created_at=v.created_at,
            completed_at=v.completed_at,
            issues=[self._issue_to_response(i) for i in v.issues],
        )

    def _resolve_scheme(self, payload: VerificationRunRequest) -> ScholarshipScheme | None:
        if payload.scheme_id is not None:
            scheme = self.scheme_repo.get_by_id(payload.scheme_id)
            if scheme is None:
                raise NotFoundError("Selected scholarship scheme not found.", code="SCHEME_NOT_FOUND")
            return scheme
        if payload.scheme_code:
            scheme = self.scheme_repo.get_by_code(payload.scheme_code)
            if scheme is None:
                raise NotFoundError("Selected scholarship scheme code not found.", code="SCHEME_NOT_FOUND")
            return scheme
        return self.scheme_repo.get_by_code("DEMO_GENERAL_READINESS")

    def _evaluate_documents_and_score(
        self,
        user: User,
        documents: list[Document],
        scheme: ScholarshipScheme | None,
    ) -> tuple[str, float, dict[str, Any], list[DetectedIssueDraft]]:
        profile = self.profile_repo.get_by_user_id(user.id)
        drafts: list[DetectedIssueDraft] = []
        expiry_summary: list[dict[str, Any]] = []
        ocr_summary_docs: list[dict[str, Any]] = []
        incomplete_processing = False

        if not documents:
            drafts.append(
                DetectedIssueDraft(
                    category=IssueCategory.MISSING_DOCUMENT,
                    severity=IssueSeverity.HIGH,
                    title="No documents uploaded",
                    description="No documents were found on your account for verification.",
                    affected_document_ids=[],
                    affected_fields=[],
                    detected_value="0 documents",
                    expected_value=">= 1 document",
                    suggestion="Upload your identity, domicile, academic, and certificate documents before running verification.",
                    confidence=1.0,
                    manual_review_recommended=False,
                )
            )

        for doc in documents:
            spec = get_category_spec(doc.category)
            extracted = doc.extracted_data or {}
            fields = extracted.get("fields") or {}

            if doc.processing_status in {ProcessingStatus.UPLOADED.value, ProcessingStatus.PROCESSING.value}:
                incomplete_processing = True
                drafts.append(
                    DetectedIssueDraft(
                        category=IssueCategory.INCOMPLETE_DOCUMENT,
                        severity=IssueSeverity.MEDIUM,
                        title=f"{spec.display_name} is still processing",
                        description="Document OCR/extraction has not completed yet.",
                        affected_document_ids=[str(doc.id)],
                        affected_fields=[],
                        detected_value=doc.processing_status,
                        expected_value=ProcessingStatus.PROCESSED.value,
                        suggestion="Wait for processing to finish or trigger reprocessing, then re-run verification.",
                        confidence=1.0,
                        manual_review_recommended=True,
                    )
                )
            elif doc.processing_status == ProcessingStatus.FAILED.value:
                incomplete_processing = True
                drafts.append(
                    DetectedIssueDraft(
                        category=IssueCategory.INCOMPLETE_DOCUMENT,
                        severity=IssueSeverity.HIGH,
                        title=f"Processing failed for {spec.display_name}",
                        description="Could not process this document reliably.",
                        affected_document_ids=[str(doc.id)],
                        affected_fields=[],
                        detected_value=doc.processing_status,
                        expected_value=ProcessingStatus.PROCESSED.value,
                        suggestion="Re-upload a clear, unlocked PDF or sharp image.",
                        confidence=1.0,
                        manual_review_recommended=True,
                    )
                )

            if doc.quality_score is not None and doc.quality_score < 60.0:
                drafts.append(
                    DetectedIssueDraft(
                        category=IssueCategory.LOW_IMAGE_QUALITY,
                        severity=IssueSeverity.MEDIUM,
                        title=f"Low image quality on {spec.display_name}",
                        description=f"Image quality score is {doc.quality_score}/100, which may reduce readability.",
                        affected_document_ids=[str(doc.id)],
                        affected_fields=[],
                        detected_value=str(doc.quality_score),
                        expected_value=">= 60.0",
                        suggestion="Upload a well-lit, higher-resolution scan or photo without blur.",
                        confidence=0.9,
                        manual_review_recommended=True,
                    )
                )

            if spec.requires_ocr:
                if doc.ocr_status in {OCRStatus.FAILED.value, OCRStatus.PARTIAL.value} or (
                    doc.ocr_confidence is not None and doc.ocr_confidence < self.settings.OCR_CONFIDENCE_THRESHOLD
                ):
                    drafts.append(
                        DetectedIssueDraft(
                            category=IssueCategory.OCR_UNCERTAIN,
                            severity=IssueSeverity.MEDIUM,
                            title=f"Uncertain OCR extraction on {spec.display_name}",
                            description=(
                                f"OCR status is {doc.ocr_status} (confidence: {doc.ocr_confidence or 0}%). "
                                "Automated text extraction may be incomplete."
                            ),
                            affected_document_ids=[str(doc.id)],
                            affected_fields=[],
                            detected_value=str(doc.ocr_confidence or 0),
                            expected_value=f">= {self.settings.OCR_CONFIDENCE_THRESHOLD}",
                            suggestion="Review extracted values manually or upload a sharper scan.",
                            confidence=0.85,
                            manual_review_recommended=True,
                        )
                    )

                # Document type mismatch check
                detected_cat = extracted.get("detected_category")
                detected_cat_conf = float(extracted.get("detected_category_confidence") or 0.0)
                if (
                    detected_cat
                    and detected_cat != doc.category
                    and doc.category != "other"
                    and detected_cat_conf >= 0.75
                ):
                    detected_spec = get_category_spec(detected_cat)
                    drafts.append(
                        DetectedIssueDraft(
                            category=IssueCategory.DOCUMENT_TYPE_MISMATCH,
                            severity=IssueSeverity.HIGH,
                            title=f"Possible document category mismatch for {spec.display_name}",
                            description=(
                                f"Uploaded under '{spec.display_name}', but extracted keywords resemble "
                                f"'{detected_spec.display_name}'."
                            ),
                            affected_document_ids=[str(doc.id)],
                            affected_fields=["category"],
                            detected_value=detected_cat,
                            expected_value=doc.category,
                            suggestion="Verify the uploaded file and update its category if needed.",
                            confidence=detected_cat_conf,
                            manual_review_recommended=True,
                        )
                    )

            # Expiry check
            exp_eval = evaluate_document_expiry(
                category=doc.category,
                stored_expiry_date=doc.expiry_date,
                extracted_fields=fields,
            )
            expiry_summary.append(
                {
                    "document_id": str(doc.id),
                    "category": doc.category,
                    "status": exp_eval.status,
                    "expiry_date": exp_eval.expiry_date.isoformat() if exp_eval.expiry_date else None,
                    "days_remaining": exp_eval.days_remaining,
                }
            )
            if exp_eval.issue_category and exp_eval.severity and exp_eval.title:
                drafts.append(
                    DetectedIssueDraft(
                        category=exp_eval.issue_category,
                        severity=exp_eval.severity,
                        title=exp_eval.title,
                        description=exp_eval.description or "",
                        affected_document_ids=[str(doc.id)],
                        affected_fields=["expiry_date"],
                        detected_value=exp_eval.expiry_date.isoformat() if exp_eval.expiry_date else None,
                        expected_value="Valid future date",
                        suggestion=exp_eval.suggestion or "Verify certificate validity.",
                        confidence=0.9,
                        manual_review_recommended=exp_eval.status == "UNKNOWN",
                    )
                )

            ocr_summary_docs.append(
                {
                    "document_id": str(doc.id),
                    "category": doc.category,
                    "ocr_status": doc.ocr_status,
                    "ocr_confidence": doc.ocr_confidence,
                    "quality_score": doc.quality_score,
                }
            )

        cmp_result = self.comparison_service.compare(user, profile, documents)
        drafts.extend(cmp_result.issues)

        elig_result = self.eligibility_service.evaluate(profile, documents, scheme)
        drafts.extend(elig_result.issues)

        # Transparent readiness scoring
        score = 100.0
        explanations: list[str] = ["Starting baseline score: 100.0"]

        if not documents:
            score = 0.0
            explanations = ["Score is 0.0 because no documents are uploaded."]
        else:
            missing_count = len(elig_result.missing_documents)
            if missing_count > 0:
                penalty = missing_count * self.settings.SCORE_MISSING_REQUIRED_DOC_PENALTY
                score -= penalty
                explanations.append(f"-{penalty:.1f}: {missing_count} required document(s) missing")

            for draft in drafts:
                if draft.category == IssueCategory.MISSING_DOCUMENT and missing_count > 0:
                    continue
                if draft.category == IssueCategory.EXPIRED_CERTIFICATE:
                    p = self.settings.SCORE_EXPIRED_CERT_PENALTY
                elif draft.category == IssueCategory.OCR_UNCERTAIN:
                    p = self.settings.SCORE_LOW_OCR_PENALTY
                elif draft.category == IssueCategory.LOW_IMAGE_QUALITY:
                    p = self.settings.SCORE_LOW_QUALITY_PENALTY
                elif draft.severity == IssueSeverity.CRITICAL:
                    p = self.settings.SCORE_CRITICAL_ISSUE_PENALTY
                elif draft.severity == IssueSeverity.HIGH:
                    p = self.settings.SCORE_HIGH_ISSUE_PENALTY
                elif draft.severity == IssueSeverity.MEDIUM:
                    p = self.settings.SCORE_MEDIUM_ISSUE_PENALTY
                elif draft.severity == IssueSeverity.LOW:
                    p = self.settings.SCORE_LOW_ISSUE_PENALTY
                else:
                    p = 0.0
                if p > 0:
                    score -= p
                    explanations.append(f"-{p:.1f}: {draft.title} ({draft.severity.value})")

            score = round(max(0.0, min(100.0, score)), 2)
            if incomplete_processing and score >= 100.0:
                score = 75.0
                explanations.append("Capped at 75.0 because one or more documents are not fully processed.")

        # Determine overall verification status
        has_critical_or_high = any(
            d.severity in {IssueSeverity.CRITICAL, IssueSeverity.HIGH} for d in drafts
        )
        has_warnings = any(
            d.severity in {IssueSeverity.MEDIUM, IssueSeverity.LOW} for d in drafts
        )
        if not documents or elig_result.missing_documents or incomplete_processing:
            status = VerificationStatus.INCOMPLETE.value
        elif has_critical_or_high:
            status = VerificationStatus.ACTION_REQUIRED.value
        elif has_warnings:
            status = VerificationStatus.READY_WITH_WARNINGS.value
        else:
            status = VerificationStatus.READY.value

        # Update document-level verification statuses
        issues_by_doc: dict[str, list[DetectedIssueDraft]] = {}
        for d in drafts:
            for doc_id in d.affected_document_ids:
                issues_by_doc.setdefault(doc_id, []).append(d)

        for doc in documents:
            doc_issues = issues_by_doc.get(str(doc.id), [])
            if any(i.severity in {IssueSeverity.CRITICAL, IssueSeverity.HIGH} for i in doc_issues):
                doc.verification_status = DocumentVerificationStatus.ISSUE_DETECTED.value
            elif doc_issues:
                doc.verification_status = DocumentVerificationStatus.WARNING.value
            else:
                doc.verification_status = DocumentVerificationStatus.VERIFIED.value

        summary: dict[str, Any] = {
            "scheme_code": scheme.scheme_code if scheme else None,
            "scheme_name": scheme.name if scheme else "General Check",
            "is_demo_rules": scheme.is_demo if scheme else True,
            "documents_checked": [
                {
                    "document_id": str(doc.id),
                    "category": doc.category,
                    "original_filename": doc.original_filename,
                    "processing_status": doc.processing_status,
                    "verification_status": doc.verification_status,
                }
                for doc in documents
            ],
            "missing_documents": elig_result.missing_documents,
            "comparison_summary": {
                "name_status": cmp_result.name_status,
                "dob_status": cmp_result.dob_status,
                "address_status": cmp_result.address_status,
                "category_status": cmp_result.category_status,
                "academic_status": cmp_result.academic_status,
                "details": cmp_result.details,
            },
            "certificate_validity_summary": expiry_summary,
            "ocr_summary": ocr_summary_docs,
            "score_explanation": explanations,
            "disclaimer": OFFICIAL_DISCLAIMER,
        }
        return status, score, summary, drafts

    def run_verification(self, user: User, payload: VerificationRunRequest) -> VerificationDetailResponse:
        scheme = self._resolve_scheme(payload)
        documents = self.doc_repo.get_all_for_user(user.id, payload.document_ids)
        status, score, summary, drafts = self._evaluate_documents_and_score(user, documents, scheme)

        verification = Verification(
            user_id=user.id,
            scheme_id=scheme.id if scheme else None,
            status=status,
            readiness_score=score,
            rules_version=scheme.version if scheme else DEMO_RULES_VERSION,
            summary=summary,
            completed_at=datetime.now(timezone.utc),
        )
        self.ver_repo.create(verification)
        self.db.flush()

        issue_models = [
            VerificationIssue(
                verification_id=verification.id,
                category=d.category.value,
                severity=d.severity.value,
                title=d.title,
                description=d.description,
                affected_document_ids=d.affected_document_ids,
                affected_fields=d.affected_fields,
                detected_value=d.detected_value,
                expected_value=d.expected_value,
                suggestion=d.suggestion,
                confidence=d.confidence,
                manual_review_recommended=d.manual_review_recommended,
            )
            for d in drafts
        ]
        if issue_models:
            self.ver_repo.add_issues(issue_models)

        self.db.commit()
        saved = self.ver_repo.get_by_id(verification.id)
        assert saved is not None
        logger.info("Verification run completed", extra={"user_id": str(user.id)})
        return self._to_detail_response(saved)

    def _get_owned_verification(self, user: User, verification_id: UUID) -> Verification:
        verification = self.ver_repo.get_by_id(verification_id)
        if verification is None:
            raise NotFoundError("Verification record not found.", code="VERIFICATION_NOT_FOUND")
        if verification.user_id != user.id:
            raise PermissionDeniedError("You do not have access to this verification.")
        return verification

    def list_verifications(
        self,
        user: User,
        status: str | None = None,
        scheme_id: UUID | None = None,
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedResult[VerificationResponse]:
        items, total = self.ver_repo.list_by_user(
            user_id=user.id,
            status=status,
            scheme_id=scheme_id,
            page=page,
            page_size=page_size,
        )
        total_pages = math.ceil(total / page_size) if total > 0 else 0
        return PaginatedResult[VerificationResponse](
            items=[self._to_response(item) for item in items],
            pagination=PaginationMeta(
                page=page,
                page_size=page_size,
                total_items=total,
                total_pages=total_pages,
            ),
        )

    def get_verification(self, user: User, verification_id: UUID) -> VerificationDetailResponse:
        verification = self._get_owned_verification(user, verification_id)
        return self._to_detail_response(verification)

    def get_verification_issues(
        self,
        user: User,
        verification_id: UUID,
        severity: str | None = None,
        category: str | None = None,
    ) -> list[VerificationIssueResponse]:
        self._get_owned_verification(user, verification_id)
        issues = self.ver_repo.get_issues_for_verification(verification_id, severity=severity, category=category)
        return [self._issue_to_response(i) for i in issues]

    def recheck_verification(self, user: User, verification_id: UUID) -> VerificationDetailResponse:
        existing = self._get_owned_verification(user, verification_id)
        scheme = self.scheme_repo.get_by_id(existing.scheme_id) if existing.scheme_id else None
        documents = self.doc_repo.get_all_for_user(user.id)
        status, score, summary, drafts = self._evaluate_documents_and_score(user, documents, scheme)

        self.ver_repo.delete_issues_for_verification(existing.id)
        existing.status = status
        existing.readiness_score = score
        existing.summary = summary
        existing.completed_at = datetime.now(timezone.utc)

        issue_models = [
            VerificationIssue(
                verification_id=existing.id,
                category=d.category.value,
                severity=d.severity.value,
                title=d.title,
                description=d.description,
                affected_document_ids=d.affected_document_ids,
                affected_fields=d.affected_fields,
                detected_value=d.detected_value,
                expected_value=d.expected_value,
                suggestion=d.suggestion,
                confidence=d.confidence,
                manual_review_recommended=d.manual_review_recommended,
            )
            for d in drafts
        ]
        if issue_models:
            self.ver_repo.add_issues(issue_models)

        self.db.commit()
        refreshed = self.ver_repo.get_by_id(existing.id)
        assert refreshed is not None
        return self._to_detail_response(refreshed)

