"""Modular OCR orchestration service for images and PDFs."""

import io
from typing import Any

from PIL import Image

from app.core.config import get_settings
from app.core.constants import (
    DocumentVerificationStatus,
    OCRStatus,
    ProcessingStatus,
)
from app.core.logging import get_logger
from app.models.document import Document
from app.processors.field_extractor import extract_structured_fields
from app.processors.image_processor import assess_and_preprocess_image
from app.processors.ocr_processor import OCRProvider, get_ocr_provider
from app.processors.pdf_processor import extract_pdf_pages
from app.rules.document_rules import get_category_spec
from app.utils.date_utils import parse_flexible_date
from app.utils.masking import mask_extracted_fields


logger = get_logger(__name__)


class OCRService:
    def __init__(self, ocr_provider: OCRProvider | None = None) -> None:
        self.settings = get_settings()
        self.ocr_provider = ocr_provider or get_ocr_provider()

    def process_document(self, document: Document, raw_bytes: bytes) -> Document:
        """Run image/PDF preprocessing, OCR, and structured field extraction on a Document."""
        spec = get_category_spec(document.category)
        detected_issues: list[dict[str, Any]] = []
        pages_text: list[tuple[int, str, float]] = []
        quality_scores: list[float] = []
        ocr_warnings: list[str] = []

        document.processing_status = ProcessingStatus.PROCESSING.value

        try:
            if document.mime_type == "application/pdf":
                pdf_result = extract_pdf_pages(raw_bytes, render_sparse_pages=spec.requires_ocr)
                for page in pdf_result.pages:
                    if len(page.embedded_text) >= 40:
                        pages_text.append((page.page_number, page.embedded_text, 95.0))
                        quality_scores.append(90.0)
                    elif spec.requires_ocr and page.rendered_png_bytes is not None:
                        assessment = assess_and_preprocess_image(page.rendered_png_bytes)
                        quality_scores.append(assessment.quality_score)
                        for w in assessment.issues:
                            detected_issues.append({"type": "IMAGE_QUALITY", "message": f"Page {page.page_number}: {w}"})
                        ocr_res = self.ocr_provider.extract_text(assessment.preprocessed_image)
                        ocr_warnings.extend(ocr_res.warnings)
                        pages_text.append((page.page_number, ocr_res.text, ocr_res.confidence))
                    else:
                        pages_text.append((page.page_number, page.embedded_text, 70.0 if page.embedded_text else 0.0))
                        quality_scores.append(80.0)
            else:
                assessment = assess_and_preprocess_image(raw_bytes)
                quality_scores.append(assessment.quality_score)
                for w in assessment.issues:
                    detected_issues.append({"type": "IMAGE_QUALITY", "message": w})
                if spec.requires_ocr:
                    ocr_res = self.ocr_provider.extract_text(assessment.preprocessed_image)
                    ocr_warnings.extend(ocr_res.warnings)
                    pages_text.append((1, ocr_res.text, ocr_res.confidence))
                else:
                    document.ocr_status = OCRStatus.SKIPPED.value
                    document.ocr_confidence = None
                    document.quality_score = assessment.quality_score
                    document.processing_status = (
                        ProcessingStatus.NEEDS_REVIEW.value
                        if assessment.quality_score < 60.0
                        else ProcessingStatus.PROCESSED.value
                    )
                    document.issues_detected = detected_issues or None
                    document.verification_status = (
                        DocumentVerificationStatus.WARNING.value
                        if detected_issues
                        else DocumentVerificationStatus.UNVERIFIED.value
                    )
                    return document

            avg_quality = round(sum(quality_scores) / len(quality_scores), 2) if quality_scores else 0.0
            conf_values = [conf for _, txt, conf in pages_text if txt.strip() or conf > 0]
            avg_conf = round(sum(conf_values) / len(conf_values), 2) if conf_values else 0.0

            extracted = extract_structured_fields(
                pages_text=pages_text,
                document_id=str(document.id),
                base_confidence=avg_conf,
                confidence_threshold=self.settings.OCR_CONFIDENCE_THRESHOLD,
            )
            extracted["warnings"] = list(dict.fromkeys(ocr_warnings))
            extracted = mask_extracted_fields(extracted) or extracted

            fields = extracted.get("fields", {})
            expiry_val = (fields.get("expiry_date") or {}).get("value")
            parsed_expiry = parse_flexible_date(expiry_val)
            if parsed_expiry is not None:
                document.expiry_date = parsed_expiry

            for w in extracted["warnings"]:
                detected_issues.append({"type": "OCR_WARNING", "message": w})

            has_any_text = any(bool(txt.strip()) for _, txt, _ in pages_text)
            if not has_any_text:
                document.ocr_status = OCRStatus.FAILED.value
                document.processing_status = ProcessingStatus.NEEDS_REVIEW.value
                detected_issues.append({
                    "type": "OCR_EMPTY",
                    "message": "No readable text could be extracted from the document.",
                })
            elif avg_conf < self.settings.OCR_CONFIDENCE_THRESHOLD:
                document.ocr_status = OCRStatus.PARTIAL.value
                document.processing_status = ProcessingStatus.NEEDS_REVIEW.value
                detected_issues.append({
                    "type": "OCR_LOW_CONFIDENCE",
                    "message": f"OCR confidence ({avg_conf}%) is below threshold ({self.settings.OCR_CONFIDENCE_THRESHOLD}%).",
                })
            else:
                document.ocr_status = OCRStatus.COMPLETED.value
                document.processing_status = (
                    ProcessingStatus.NEEDS_REVIEW.value
                    if avg_quality < 60.0
                    else ProcessingStatus.PROCESSED.value
                )

            document.ocr_confidence = avg_conf
            document.quality_score = avg_quality
            document.extracted_data = extracted
            document.issues_detected = detected_issues or None
            document.verification_status = (
                DocumentVerificationStatus.WARNING.value
                if detected_issues
                else DocumentVerificationStatus.UNVERIFIED.value
            )
            return document
        except Exception as exc:
            logger.exception("Document OCR processing error for document_id=%s", str(document.id))
            document.processing_status = ProcessingStatus.FAILED.value
            document.ocr_status = OCRStatus.FAILED.value
            document.issues_detected = [{"type": "PROCESSING_ERROR", "message": str(exc)}]
            return document

