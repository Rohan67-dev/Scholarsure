"""Document upload, validation, storage, and lifecycle management service."""

import math
from uuid import UUID

from fastapi import UploadFile
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.constants import DocumentCategory, OCRStatus, ProcessingStatus
from app.core.exceptions import (
    ConflictError,
    NotFoundError,
    PayloadTooLargeError,
    PermissionDeniedError,
    ValidationAppError,
)
from app.core.logging import get_logger
from app.models.document import Document
from app.models.user import User
from app.processors.image_processor import assess_and_preprocess_image
from app.processors.pdf_processor import extract_pdf_pages
from app.repositories.document_repository import DocumentRepository
from app.schemas.common import PaginatedResult, PaginationMeta
from app.schemas.document import DocumentResponse
from app.services.ocr_service import OCRService
from app.storage.local_storage import get_storage
from app.storage.storage_interface import StorageInterface
from app.utils.file_utils import compute_sha256, validate_upload_file
from app.utils.masking import mask_extracted_fields


logger = get_logger(__name__)


class DocumentService:
    def __init__(
        self,
        db: Session,
        storage: StorageInterface | None = None,
        ocr_service: OCRService | None = None,
    ) -> None:
        self.db = db
        self.settings = get_settings()
        self.repo = DocumentRepository(db)
        self.storage = storage or get_storage()
        self.ocr_service = ocr_service or OCRService()

    def to_response(self, doc: Document) -> DocumentResponse:
        return DocumentResponse(
            id=doc.id,
            user_id=doc.user_id,
            category=doc.category,
            original_filename=doc.original_filename,
            mime_type=doc.mime_type,
            file_size=doc.file_size,
            file_hash=doc.file_hash,
            processing_status=doc.processing_status,
            ocr_status=doc.ocr_status,
            ocr_confidence=doc.ocr_confidence,
            quality_score=doc.quality_score,
            expiry_date=doc.expiry_date,
            verification_status=doc.verification_status,
            version=doc.version,
            extracted_data=mask_extracted_fields(doc.extracted_data),
            issues_detected=doc.issues_detected,
            uploaded_at=doc.uploaded_at,
            updated_at=doc.updated_at,
        )

    def _get_owned_document(self, user: User, document_id: UUID) -> Document:
        doc = self.repo.get_by_id(document_id)
        if doc is None:
            raise NotFoundError("Document not found.", code="DOCUMENT_NOT_FOUND")
        if doc.user_id != user.id:
            raise PermissionDeniedError("You do not have access to this document.")
        return doc

    async def upload_document(
        self,
        user: User,
        file: UploadFile,
        category: DocumentCategory,
        allow_duplicate: bool = False,
        run_ocr_immediately: bool = True,
    ) -> DocumentResponse:
        raw_bytes = await file.read()
        if not raw_bytes:
            raise ValidationAppError("Uploaded file is empty.", code="EMPTY_FILE", field="file")
        if len(raw_bytes) > self.settings.max_upload_size_bytes:
            raise PayloadTooLargeError(
                f"File size exceeds maximum limit of {self.settings.MAX_UPLOAD_SIZE_MB} MB."
            )

        safe_name, canonical_mime, canonical_ext = validate_upload_file(
            filename=file.filename,
            declared_content_type=file.content_type,
            data=raw_bytes,
        )

        # Validate file integrity before saving
        if canonical_mime == "application/pdf":
            extract_pdf_pages(raw_bytes, render_sparse_pages=False)
        else:
            assess_and_preprocess_image(raw_bytes)

        file_hash = compute_sha256(raw_bytes)
        if not allow_duplicate:
            existing = self.repo.get_by_user_and_hash(user.id, file_hash)
            if existing is not None:
                raise ConflictError(
                    message=f"Duplicate document detected (matches existing '{existing.original_filename}').",
                    code="DUPLICATE_DOCUMENT",
                    field="file",
                )

        existing_count = self.repo.count_by_user_and_category(user.id, category.value)
        storage_key = self.storage.save(str(user.id), canonical_ext, raw_bytes)

        doc = Document(
            user_id=user.id,
            category=category.value,
            original_filename=safe_name,
            storage_key=storage_key,
            mime_type=canonical_mime,
            file_size=len(raw_bytes),
            file_hash=file_hash,
            processing_status=ProcessingStatus.UPLOADED.value,
            ocr_status=OCRStatus.PENDING.value,
            version=existing_count + 1,
        )
        self.repo.create(doc)
        self.db.flush()

        if run_ocr_immediately:
            self.ocr_service.process_document(doc, raw_bytes)

        self.db.commit()
        self.db.refresh(doc)
        logger.info("Document uploaded", extra={"user_id": str(user.id)})
        return self.to_response(doc)

    def list_documents(
        self,
        user: User,
        category: str | None = None,
        processing_status: str | None = None,
        search: str | None = None,
        sort_by: str = "uploaded_at",
        sort_order: str = "desc",
        page: int = 1,
        page_size: int = 20,
    ) -> PaginatedResult[DocumentResponse]:
        items, total = self.repo.list_by_user(
            user_id=user.id,
            category=category,
            processing_status=processing_status,
            search=search,
            sort_by=sort_by,
            sort_order=sort_order,
            page=page,
            page_size=page_size,
        )
        total_pages = math.ceil(total / page_size) if total > 0 else 0
        return PaginatedResult[DocumentResponse](
            items=[self.to_response(item) for item in items],
            pagination=PaginationMeta(
                page=page,
                page_size=page_size,
                total_items=total,
                total_pages=total_pages,
            ),
        )

    def get_document(self, user: User, document_id: UUID) -> DocumentResponse:
        doc = self._get_owned_document(user, document_id)
        return self.to_response(doc)

    def download_document(self, user: User, document_id: UUID) -> tuple[bytes, str, str]:
        doc = self._get_owned_document(user, document_id)
        content = self.storage.read(doc.storage_key)
        return content, doc.mime_type, doc.original_filename

    def delete_document(self, user: User, document_id: UUID) -> None:
        doc = self._get_owned_document(user, document_id)
        storage_key = doc.storage_key
        self.repo.delete(doc)
        self.db.commit()
        self.storage.delete(storage_key)
        logger.info("Document deleted", extra={"user_id": str(user.id)})

    def reprocess_document(self, user: User, document_id: UUID) -> DocumentResponse:
        doc = self._get_owned_document(user, document_id)
        raw_bytes = self.storage.read(doc.storage_key)
        self.ocr_service.process_document(doc, raw_bytes)
        self.db.commit()
        self.db.refresh(doc)
        return self.to_response(doc)

    def update_category(self, user: User, document_id: UUID, category: DocumentCategory) -> DocumentResponse:
        doc = self._get_owned_document(user, document_id)
        doc.category = category.value
        self.db.commit()
        self.db.refresh(doc)
        return self.to_response(doc)

