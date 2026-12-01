"""Health check and configurable scholarship schemes endpoints tests."""

from fastapi.testclient import TestClient

from tests.helpers import make_pdf_bytes, register_and_login


def test_health_endpoints(client: TestClient):
    resp = client.get("/api/v1/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["success"] is True
    assert body["data"]["database"] == "connected"
    assert body["data"]["ai_provider"] == "none"

    db_resp = client.get("/api/v1/health/database")
    assert db_resp.status_code == 200
    assert db_resp.json()["data"]["database"] == "connected"


def test_schemes_and_student_checklist(client: TestClient):
    list_resp = client.get("/api/v1/schemes")
    assert list_resp.status_code == 200
    items = list_resp.json()["data"]["items"]
    assert len(items) >= 4
    assert all(item["is_demo"] is True for item in items)

    scheme_id = items[0]["id"]
    detail_resp = client.get(f"/api/v1/schemes/{scheme_id}")
    assert detail_resp.status_code == 200
    assert "disclaimer" in detail_resp.json()["data"]

    reqs_resp = client.get(f"/api/v1/schemes/{scheme_id}/requirements")
    assert reqs_resp.status_code == 200

    token, _, _ = register_and_login(client)
    headers = {"Authorization": f"Bearer {token}"}
    client.post(
        "/api/v1/documents/upload",
        headers=headers,
        files={"file": ("aadhaar.pdf", make_pdf_bytes(["Full Name: Aarav"]), "application/pdf")},
        data={"category": "aadhaar_card"},
    )

    checklist_resp = client.get(f"/api/v1/schemes/{scheme_id}/checklist", headers=headers)
    assert checklist_resp.status_code == 200
    checklist = checklist_resp.json()["data"]["checklist"]
    aadhaar_item = next((c for c in checklist if c["category"] == "aadhaar_card"), None)
    assert aadhaar_item is not None
    assert aadhaar_item["uploaded"] is True
