"""Verification reports and PDF/JSON export tests."""

from fastapi.testclient import TestClient

from tests.helpers import make_pdf_bytes, register_and_login


def test_report_generation_summary_and_exports(client: TestClient):
    token_a, _, _ = register_and_login(client, email="reporta@example.com")
    token_b, _, _ = register_and_login(client, email="reportb@example.com")
    headers_a = {"Authorization": f"Bearer {token_a}"}
    headers_b = {"Authorization": f"Bearer {token_b}"}

    client.post(
        "/api/v1/documents/upload",
        headers=headers_a,
        files={"file": ("aadhaar.pdf", make_pdf_bytes(["UIDAI", "Full Name: Aarav Rajesh Patil"]), "application/pdf")},
        data={"category": "aadhaar_card"},
    )
    ver = client.post(
        "/api/v1/verification/run",
        headers=headers_a,
        json={"scheme_code": "DEMO_GENERAL_READINESS"},
    ).json()["data"]
    report_id = ver["id"]

    # List reports
    list_resp = client.get("/api/v1/reports", headers=headers_a)
    assert list_resp.status_code == 200
    assert list_resp.json()["data"]["pagination"]["total_items"] == 1

    # Summary
    sum_resp = client.get(f"/api/v1/reports/{report_id}/summary", headers=headers_a)
    assert sum_resp.status_code == 200
    assert "disclaimer" in sum_resp.json()["data"]

    # Detail
    det_resp = client.get(f"/api/v1/reports/{report_id}", headers=headers_a)
    assert det_resp.status_code == 200
    detail = det_resp.json()["data"]
    assert "findings_classification" in detail
    assert "system_detected_problems" in detail["findings_classification"]
    assert "manual_verification_recommendations" in detail["findings_classification"]

    # Export JSON
    json_exp = client.post(f"/api/v1/reports/{report_id}/export", headers=headers_a, json={"format": "json"})
    assert json_exp.status_code == 200
    assert json_exp.json()["success"] is True

    # Export PDF
    pdf_exp = client.post(f"/api/v1/reports/{report_id}/export", headers=headers_a, json={"format": "pdf"})
    assert pdf_exp.status_code == 200
    assert pdf_exp.headers["content-type"] == "application/pdf"
    assert pdf_exp.content.startswith(b"%PDF-")

    # User B cannot access User A's report
    assert client.get(f"/api/v1/reports/{report_id}", headers=headers_b).status_code == 403
