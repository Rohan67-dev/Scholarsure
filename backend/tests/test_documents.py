"""Document upload, validation, ownership, duplicate, and deletion tests."""

from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.storage.local_storage import get_storage
from tests.helpers import make_pdf_bytes, make_png_bytes, register_and_login


def test_valid_pdf_and_png_upload_download_delete(client: TestClient):
    token, _, _ = register_and_login(client)
    headers = {"Authorization": f"Bearer {token}"}

    pdf_data = make_pdf_bytes(
        [
            "GOVERNMENT OF MAHARASHTRA",
            "INCOME CERTIFICATE",
            "Full Name: Aarav Rajesh Patil",
            "Annual Income: Rs. 250000",
            "Issue Date: 01/05/2026",
        ]
    )
    up_resp = client.post(
        "/api/v1/documents/upload",
        headers=headers,
        files={"file": ("income_cert.pdf", pdf_data, "application/pdf")},
        data={"category": "income_certificate"},
    )
    assert up_resp.status_code == 201, up_resp.text
    doc = up_resp.json()["data"]
    doc_id = doc["id"]
    assert doc["category"] == "income_certificate"
    assert doc["processing_status"] == "PROCESSED"

    # Download works for owner
    dl_resp = client.get(f"/api/v1/documents/{doc_id}/download", headers=headers)
    assert dl_resp.status_code == 200
    assert dl_resp.content.startswith(b"%PDF-")

    # Category update
    cat_resp = client.patch(
        f"/api/v1/documents/{doc_id}/category",
        headers=headers,
        json={"category": "domicile_certificate"},
    )
    assert cat_resp.status_code == 200
    assert cat_resp.json()["data"]["category"] == "domicile_certificate"

    # Reprocess returns 202
    rep_resp = client.post(f"/api/v1/documents/{doc_id}/reprocess", headers=headers)
    assert rep_resp.status_code == 202

    # Upload PNG
    png_data = make_png_bytes(800, 600)
    png_resp = client.post(
        "/api/v1/documents/upload",
        headers=headers,
        files={"file": ("photo.png", png_data, "image/png")},
        data={"category": "passport_photograph"},
    )
    assert png_resp.status_code == 201

    # List documents with pagination
    list_resp = client.get("/api/v1/documents?page=1&page_size=10", headers=headers)
    assert list_resp.status_code == 200
    assert list_resp.json()["data"]["pagination"]["total_items"] == 2

    # Delete removes document & stored file
    del_resp = client.delete(f"/api/v1/documents/{doc_id}", headers=headers)
    assert del_resp.status_code == 204
    assert client.get(f"/api/v1/documents/{doc_id}", headers=headers).status_code == 404


def test_unsupported_file_and_invalid_signature_rejected(client: TestClient):
    token, _, _ = register_and_login(client)
    headers = {"Authorization": f"Bearer {token}"}

    exe_resp = client.post(
        "/api/v1/documents/upload",
        headers=headers,
        files={"file": ("malware.exe", b"MZ\x90\x00", "application/octet-stream")},
        data={"category": "other"},
    )
    assert exe_resp.status_code == 415

    spoofed_pdf = client.post(
        "/api/v1/documents/upload",
        headers=headers,
        files={"file": ("fake.pdf", b"not actually a pdf file", "application/pdf")},
        data={"category": "other"},
    )
    assert spoofed_pdf.status_code == 415


def test_oversized_file_rejected(client: TestClient, monkeypatch):
    token, _, _ = register_and_login(client)
    headers = {"Authorization": f"Bearer {token}"}
    settings = get_settings()
    monkeypatch.setattr(settings, "MAX_UPLOAD_SIZE_MB", 1)

    big_payload = b"%PDF-1.4\n" + (b"0" * (1024 * 1024 + 50))
    resp = client.post(
        "/api/v1/documents/upload",
        headers=headers,
        files={"file": ("huge.pdf", big_payload, "application/pdf")},
        data={"category": "other"},
    )
    assert resp.status_code == 413


def test_duplicate_document_rejected_and_unauthorized_download_blocked(client: TestClient):
    token_a, _, _ = register_and_login(client, email="usera@example.com")
    token_b, _, _ = register_and_login(client, email="userb@example.com")
    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    pdf_data = make_pdf_bytes(["Name: User A", "Certificate No: MH-2026-001"])
    first = client.post(
        "/api/v1/documents/upload",
        headers=headers_a,
        files={"file": ("doc.pdf", pdf_data, "application/pdf")},
        data={"category": "domicile_certificate"},
    )
    assert first.status_code == 201
    doc_id = first.json()["data"]["id"]

    dup = client.post(
        "/api/v1/documents/upload",
        headers=headers_a,
        files={"file": ("doc_copy.pdf", pdf_data, "application/pdf")},
        data={"category": "domicile_certificate"},
    )
    assert dup.status_code == 409

    # User B cannot view, download, or delete User A's document
    assert client.get(f"/api/v1/documents/{doc_id}", headers=headers_b).status_code == 403
    assert client.get(f"/api/v1/documents/{doc_id}/download", headers=headers_b).status_code == 403
    assert client.delete(f"/api/v1/documents/{doc_id}", headers=headers_b).status_code == 403
