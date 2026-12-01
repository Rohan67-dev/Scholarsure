"""OCR pipeline, image quality, field extraction, and masking tests."""

from fastapi.testclient import TestClient
from PIL import Image

from app.processors.image_processor import assess_and_preprocess_image
from app.processors.ocr_processor import OCRPageResult, OCRProvider
from app.services.ocr_service import OCRService
from tests.helpers import make_pdf_bytes, make_png_bytes, register_and_login


class FakeLowConfOCRProvider(OCRProvider):
    def is_available(self) -> bool:
        return True

    def extract_text(self, image: Image.Image) -> OCRPageResult:
        return OCRPageResult(
            text="Name: Aarav Patil",
            confidence=38.0,
            engine="fake",
            language_used="eng",
            warnings=[],
        )


def test_pdf_field_extraction_and_sensitive_masking(client: TestClient):
    token, _, _ = register_and_login(client)
    headers = {"Authorization": f"Bearer {token}"}

    pdf_data = make_pdf_bytes(
        [
            "Unique Identification Authority of India",
            "Full Name: Aarav Rajesh Patil",
            "Date of Birth: 15/06/2005",
            "Address: 12 Shivajinagar, Pune, Maharashtra 411005",
            "Aadhaar Number: 1234 5678 9012",
        ]
    )
    resp = client.post(
        "/api/v1/documents/upload",
        headers=headers,
        files={"file": ("aadhaar.pdf", pdf_data, "application/pdf")},
        data={"category": "aadhaar_card"},
    )
    assert resp.status_code == 201
    doc = resp.json()["data"]
    assert doc["ocr_status"] == "COMPLETED"
    fields = doc["extracted_data"]["fields"]
    assert fields["full_name"]["value"] == "Aarav Rajesh Patil"
    assert fields["date_of_birth"]["value"] == "2005-06-15"
    # Sensitive Aadhaar number must be masked!
    assert fields["aadhaar_number"]["value"] == "XXXX-XXXX-9012"
    assert "1234 5678 9012" not in doc["extracted_data"]["raw_text_preview"]


def test_missing_fields_in_sparse_pdf(client: TestClient):
    token, _, _ = register_and_login(client)
    headers = {"Authorization": f"Bearer {token}"}

    pdf_data = make_pdf_bytes(["Some general header line without structured labels or dates."])
    resp = client.post(
        "/api/v1/documents/upload",
        headers=headers,
        files={"file": ("sparse.pdf", pdf_data, "application/pdf")},
        data={"category": "income_certificate"},
    )
    assert resp.status_code == 201
    fields = resp.json()["data"]["extracted_data"]["fields"]
    assert "income_amount" not in fields
    assert "expiry_date" not in fields


def test_image_quality_detection_flags_tiny_and_flat_images():
    tiny_png = make_png_bytes(width=120, height=100, draw_text=None)
    assessment = assess_and_preprocess_image(tiny_png)
    assert assessment.quality_score < 60.0
    assert any("Low resolution" in issue for issue in assessment.issues)


def test_low_confidence_ocr_marks_needs_review(db_session):
    from app.models.document import Document
    from app.models.user import User
    from app.core.security import hash_password

    user = User(
        full_name="Test Student",
        email="lowconf@example.com",
        password_hash=hash_password("StrongPass@123"),
    )
    db_session.add(user)
    db_session.flush()

    doc = Document(
        user_id=user.id,
        category="income_certificate",
        original_filename="blurry.png",
        storage_key="fake/key.png",
        mime_type="image/png",
        file_size=1024,
        file_hash="abc123",
    )
    db_session.add(doc)
    db_session.flush()

    png_bytes = make_png_bytes(800, 600)
    service = OCRService(ocr_provider=FakeLowConfOCRProvider())
    updated = service.process_document(doc, png_bytes)
    assert updated.ocr_status == "PARTIAL"
    assert updated.processing_status == "NEEDS_REVIEW"
    assert updated.extracted_data["fields"]["full_name"]["manual_confirmation_required"] is True


def test_corrupt_pdf_rejected_on_upload(client: TestClient):
    token, _, _ = register_and_login(client)
    resp = client.post(
        "/api/v1/documents/upload",
        headers={"Authorization": f"Bearer {token}"},
        files={"file": ("corrupt.pdf", b"%PDF-1.4\n%%corrupted-body", "application/pdf")},
        data={"category": "other"},
    )
    assert resp.status_code == 422
    assert resp.json()["errors"][0]["code"] == "CORRUPT_PDF"
