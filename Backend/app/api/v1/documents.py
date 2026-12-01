"""Document upload, management, download, and reprocessing endpoints."""

from uuid import UUID

from fastapi import APIRouter, Depends, File, Form, Query, Response, UploadFile, status
from sqlalchemy.orm import Session

from app.api.deps import get_current_user
from app.core.constants import DocumentCategory
from app.db.database import get_db
from app.models.user import User
from app.schemas.common import success_response
from app.schemas.document import DocumentCategoryUpdateRequest
from app.services.document_service import DocumentService


router = APIRouter(prefix="/documents", tags=["Documents"])


@router.post("/upload", status_code=status.HTTP_201_CREATED)
async def upload_document(
    file: UploadFile = File(...),
    category: DocumentCategory = Form(...),
    allow_duplicate: bool = Form(default=False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = await DocumentService(db).upload_document(
        user=current_user,
        file=file,
        category=category,
        allow_duplicate=allow_duplicate,
        run_ocr_immediately=True,
    )
    return success_response("Document uploaded and processed successfully", doc.model_dump(mode="json"))


@router.get("")
def list_documents(
    category: DocumentCategory | None = Query(default=None),
    processing_status: str | None = Query(default=None),
    search: str | None = Query(default=None, max_length=100),
    sort_by: str = Query(default="uploaded_at"),
    sort_order: str = Query(default="desc", pattern="^(asc|desc)$"),
    page: int = Query(default=1, ge=1),
    page_size: int = Query(default=20, ge=1, le=100),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    result = DocumentService(db).list_documents(
        user=current_user,
        category=category.value if category else None,
        processing_status=processing_status,
        search=search,
        sort_by=sort_by,
        sort_order=sort_order,
        page=page,
        page_size=page_size,
    )
    return success_response("Documents retrieved successfully", result.model_dump(mode="json"))


@router.get("/{document_id}")
def get_document(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = DocumentService(db).get_document(current_user, document_id)
    return success_response("Document retrieved successfully", doc.model_dump(mode="json"))


@router.get("/{document_id}/download")
def download_document(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    content, mime_type, filename = DocumentService(db).download_document(current_user, document_id)
    return Response(
        content=content,
        media_type=mime_type,
        headers={
            "Content-Disposition": f'attachment; filename="{filename}"',
            "X-Content-Type-Options": "nosniff",
            "Cache-Control": "no-store",
        },
    )


@router.delete("/{document_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_document(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    DocumentService(db).delete_document(current_user, document_id)
    return Response(status_code=status.HTTP_204_NO_CONTENT)


@router.post("/{document_id}/reprocess", status_code=status.HTTP_202_ACCEPTED)
def reprocess_document(
    document_id: UUID,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = DocumentService(db).reprocess_document(current_user, document_id)
    return success_response("Document reprocessed", doc.model_dump(mode="json"))


@router.patch("/{document_id}/category")
def update_document_category(
    document_id: UUID,
    payload: DocumentCategoryUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    doc = DocumentService(db).update_category(current_user, document_id, payload.category)
    return success_response("Document category updated", doc.model_dump(mode="json"))

