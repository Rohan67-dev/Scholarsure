"""Verification engine, cross-document comparison, expiry, and scoring tests."""

from datetime import date, timedelta

from fastapi.testclient import TestClient

from app.rules.comparison_rules import compare_names
from tests.helpers import make_pdf_bytes, register_and_login


def _setup_complete_profile(client: TestClient, headers: dict, full_name: str = "Aarav Rajesh Patil"):
    resp = client.put(
        "/api/v1/profile",
        headers=headers,
        json={
            "full_name": full_name,
            "phone": "+919876543210",
            "date_of_birth": "2005-06-15",
            "domicile_status": "MAHARASHTRA",
            "state": "Maharashtra",
            "district": "Pune",
            "taluka": "Haveli",
            "village_city": "Pune",
            "college_name": "COEP Technological University",
            "university": "SPPU",
            "course": "B.Tech",
            "academic_year": "2026-27",
            "admission_year": 2024,
            "graduation_year": 2028,
            "student_category": "OBC",
        },
    )
    assert resp.status_code == 200


def _upload_pdf(client: TestClient, headers: dict, category: str, filename: str, lines: list[str]):
    resp = client.post(
        "/api/v1/documents/upload",
        headers=headers,
        files={"file": (filename, make_pdf_bytes(lines), "application/pdf")},
        data={"category": category},
    )
    assert resp.status_code == 201, resp.text
    return resp.json()["data"]


def test_name_comparison_rules_distinguish_exact_minor_and_major():
    assert compare_names("Aarav Rajesh Patil", "Aarav Rajesh Patil").status == "EXACT"
    assert compare_names("Aarav Rajesh Patil", "Aarav Patil").status == "MINOR_VARIATION"
    assert compare_names("Aarav Rajesh Patil", "Patil Aarav Rajesh").status == "MINOR_VARIATION"
    assert compare_names("Seema Deshmukh", "Sima Deshmukh").status == "MINOR_VARIATION"
    assert compare_names("Aarav Rajesh Patil", "Vikram Suresh Joshi").status == "MAJOR_MISMATCH"


def test_ready_status_when_all_required_documents_match(client: TestClient):
    token, _, _ = register_and_login(client, full_name="Aarav Rajesh Patil")
    headers = {"Authorization": f"Bearer {token}"}
    _setup_complete_profile(client, headers)

    _upload_pdf(
        client,
        headers,
        "aadhaar_card",
        "aadhaar.pdf",
        [
            "Unique Identification Authority of India",
            "Full Name: Aarav Rajesh Patil",
            "Date of Birth: 15/06/2005",
            "Address: Pune, Maharashtra 411005",
            "District: Pune",
        ],
    )
    _upload_pdf(
        client,
        headers,
        "domicile_certificate",
        "domicile.pdf",
        [
            "Age Nationality and Domicile Certificate",
            "Full Name: Aarav Rajesh Patil",
            "District: Pune",
            "Address: Pune, Maharashtra 411005",
        ],
    )
    _upload_pdf(
        client,
        headers,
        "ssc_marksheet",
        "ssc.pdf",
        [
            "Maharashtra State Board Secondary School Certificate",
            "Full Name: Aarav Rajesh Patil",
            "Date of Birth: 15/06/2005",
            "Seat No: S123456",
        ],
    )
    _upload_pdf(
        client,
        headers,
        "bonafide_certificate",
        "bonafide.pdf",
        [
            "Bonafide Certificate",
            "Full Name: Aarav Rajesh Patil",
            "College Name: COEP Technological University",
            "Valid Upto: 31/12/2027",
        ],
    )
    _upload_pdf(
        client,
        headers,
        "bank_passbook",
        "bank.pdf",
        [
            "Bank Passbook",
            "Full Name: Aarav Rajesh Patil",
            "Account No: 123456789012",
            "IFSC Code: SBIN0001234",
        ],
    )

    run_resp = client.post(
        "/api/v1/verification/run",
        headers=headers,
        json={"scheme_code": "DEMO_GENERAL_READINESS"},
    )
    assert run_resp.status_code == 201
    result = run_resp.json()["data"]
    assert result["status"] == "READY"
    assert result["readiness_score"] == 100.0
    assert result["issues"] == []


def test_ready_with_warnings_on_minor_name_variation(client: TestClient):
    token, _, _ = register_and_login(client, full_name="Aarav Rajesh Patil")
    headers = {"Authorization": f"Bearer {token}"}
    _setup_complete_profile(client, headers)

    _upload_pdf(client, headers, "aadhaar_card", "aadhaar.pdf", ["UIDAI Aadhaar", "Full Name: Aarav Patil", "Date of Birth: 15/06/2005", "District: Pune"])
    _upload_pdf(client, headers, "domicile_certificate", "domicile.pdf", ["Domicile Certificate", "Full Name: Aarav Rajesh Patil", "District: Pune"])
    _upload_pdf(client, headers, "ssc_marksheet", "ssc.pdf", ["Secondary School Certificate", "Full Name: Aarav Rajesh Patil", "Date of Birth: 15/06/2005"])
    _upload_pdf(client, headers, "bonafide_certificate", "bonafide.pdf", ["Bonafide Certificate", "Full Name: Aarav Rajesh Patil", "Valid Upto: 31/12/2027"])
    _upload_pdf(client, headers, "bank_passbook", "bank.pdf", ["Passbook IFSC", "Full Name: Aarav Rajesh Patil", "IFSC: SBIN0001234"])

    run_resp = client.post(
        "/api/v1/verification/run",
        headers=headers,
        json={"scheme_code": "DEMO_GENERAL_READINESS"},
    )
    assert run_resp.status_code == 201
    result = run_resp.json()["data"]
    assert result["status"] == "READY_WITH_WARNINGS"
    assert result["readiness_score"] < 100.0
    assert any(i["category"] == "NAME_MISMATCH" and i["severity"] == "MEDIUM" for i in result["issues"])


def test_action_required_on_major_mismatch_dob_mismatch_and_expired_cert(client: TestClient):
    token, _, _ = register_and_login(client, full_name="Aarav Rajesh Patil")
    headers = {"Authorization": f"Bearer {token}"}
    _setup_complete_profile(client, headers)

    past_date = (date.today() - timedelta(days=45)).strftime("%d/%m/%Y")

    _upload_pdf(
        client,
        headers,
        "aadhaar_card",
        "aadhaar.pdf",
        ["UIDAI", "Full Name: Vikram Suresh Joshi", "Date of Birth: 01/01/2001", "District: Pune"],
    )
    _upload_pdf(client, headers, "domicile_certificate", "domicile.pdf", ["Domicile Certificate", "Full Name: Aarav Rajesh Patil", "District: Pune"])
    _upload_pdf(client, headers, "ssc_marksheet", "ssc.pdf", ["SSC", "Full Name: Aarav Rajesh Patil", "Date of Birth: 15/06/2005"])
    _upload_pdf(client, headers, "bonafide_certificate", "bonafide.pdf", ["Bonafide Certificate", "Full Name: Aarav Rajesh Patil", f"Valid Upto: {past_date}"])
    _upload_pdf(client, headers, "bank_passbook", "bank.pdf", ["Passbook", "Full Name: Aarav Rajesh Patil", "IFSC: SBIN0001234"])

    run_resp = client.post(
        "/api/v1/verification/run",
        headers=headers,
        json={"scheme_code": "DEMO_GENERAL_READINESS"},
    )
    assert run_resp.status_code == 201
    result = run_resp.json()["data"]
    assert result["status"] == "ACTION_REQUIRED"
    categories = {i["category"] for i in result["issues"]}
    assert "NAME_MISMATCH" in categories
    assert "DOB_MISMATCH" in categories
    assert "EXPIRED_CERTIFICATE" in categories

    # Verify history & issues endpoints + recheck
    vid = result["id"]
    assert client.get("/api/v1/verification", headers=headers).json()["data"]["pagination"]["total_items"] == 1
    assert client.get(f"/api/v1/verification/{vid}", headers=headers).status_code == 200
    assert len(client.get(f"/api/v1/verification/{vid}/issues?severity=CRITICAL", headers=headers).json()["data"]) >= 3
    assert client.post(f"/api/v1/verification/{vid}/recheck", headers=headers).status_code == 200


def test_incomplete_verification_when_documents_missing(client: TestClient):
    token, _, _ = register_and_login(client)
    headers = {"Authorization": f"Bearer {token}"}

    run_resp = client.post(
        "/api/v1/verification/run",
        headers=headers,
        json={"scheme_code": "DEMO_GENERAL_READINESS"},
    )
    assert run_resp.status_code == 201
    result = run_resp.json()["data"]
    assert result["status"] == "INCOMPLETE"
    assert result["readiness_score"] == 0.0
    assert any(i["category"] == "MISSING_DOCUMENT" for i in result["issues"])
