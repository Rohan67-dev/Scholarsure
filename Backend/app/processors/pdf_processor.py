"""PDF validation, text extraction, and page-to-image conversion using PyMuPDF."""

from dataclasses import dataclass

import pymupdf

from app.core.config import get_settings
from app.core.exceptions import ValidationAppError


@dataclass
class PDFPageContent:
    page_number: int
    embedded_text: str
    rendered_png_bytes: bytes | None


@dataclass
class PDFExtractionResult:
    page_count: int
    pages: list[PDFPageContent]


def extract_pdf_pages(data: bytes, render_sparse_pages: bool = True) -> PDFExtractionResult:
    """Validate PDF integrity, enforce page limit, and extract text or rendered page images."""
    settings = get_settings()
    try:
        doc = pymupdf.open(stream=data, filetype="pdf")
    except Exception as exc:
        raise ValidationAppError(
            message="Uploaded PDF file is corrupted or invalid.",
            code="CORRUPT_PDF",
            field="file",
        ) from exc

    try:
        if doc.needs_pass:
            raise ValidationAppError(
                message="Password-protected PDFs are not supported. Please upload an unlocked PDF.",
                code="ENCRYPTED_PDF",
                field="file",
            )
        page_count = doc.page_count
        if page_count <= 0:
            raise ValidationAppError(
                message="Uploaded PDF contains no pages.",
                code="EMPTY_PDF",
                field="file",
            )
        if page_count > settings.MAX_PDF_PAGES:
            raise ValidationAppError(
                message=f"PDF has {page_count} pages, exceeding the maximum limit of {settings.MAX_PDF_PAGES} pages.",
                code="PDF_TOO_MANY_PAGES",
                field="file",
            )

        pages: list[PDFPageContent] = []
        for idx in range(page_count):
            page = doc.load_page(idx)
            embedded_text = (page.get_text("text") or "").strip()
            rendered_bytes: bytes | None = None
            if render_sparse_pages and len(embedded_text) < 40:
                pix = page.get_pixmap(dpi=200, alpha=False)
                rendered_bytes = pix.tobytes("png")
            pages.append(
                PDFPageContent(
                    page_number=idx + 1,
                    embedded_text=embedded_text,
                    rendered_png_bytes=rendered_bytes,
                )
            )
        return PDFExtractionResult(page_count=page_count, pages=pages)
    finally:
        doc.close()

