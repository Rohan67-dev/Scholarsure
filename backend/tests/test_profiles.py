"""Student profile CRUD and completion calculation tests."""

from fastapi.testclient import TestClient

from tests.helpers import register_and_login


def test_profile_lifecycle_and_completion(client: TestClient):
    token, _, _ = register_and_login(client)
    headers = {"Authorization": f"Bearer {token}"}

    get_resp = client.get("/api/v1/profile", headers=headers)
    assert get_resp.status_code == 200
    data = get_resp.json()["data"]
    assert data["full_name"] == "Aarav Rajesh Patil"
    assert data["profile_completion"]["is_complete"] is False

    put_resp = client.put(
        "/api/v1/profile",
        headers=headers,
        json={
            "full_name": "Aarav Rajesh Patil",
            "phone": "+919876543210",
            "date_of_birth": "2005-06-15",
            "gender": "Male",
            "domicile_status": "MAHARASHTRA",
            "state": "Maharashtra",
            "district": "Pune",
            "taluka": "Haveli",
            "village_city": "Pune",
            "college_name": "COEP Technological University",
            "university": "SPPU",
            "course": "B.Tech",
            "branch": "Computer Engineering",
            "academic_year": "2026-27",
            "admission_year": 2024,
            "graduation_year": 2028,
            "student_category": "OBC",
            "scholarship_info": {"declared_annual_income": 350000, "previous_year_percentage": 84.5},
        },
    )
    assert put_resp.status_code == 200
    updated = put_resp.json()["data"]
    assert updated["district"] == "Pune"
    assert updated["profile_completion"]["completion_percentage"] == 100.0
    assert updated["profile_completion"]["is_complete"] is True

    patch_resp = client.patch(
        "/api/v1/profile",
        headers=headers,
        json={"taluka": "Mulshi"},
    )
    assert patch_resp.status_code == 200
    assert patch_resp.json()["data"]["taluka"] == "Mulshi"

    comp_resp = client.get("/api/v1/profile/completion", headers=headers)
    assert comp_resp.status_code == 200
    assert comp_resp.json()["data"]["completion_percentage"] == 100.0


def test_profile_invalid_graduation_year_rejected(client: TestClient):
    token, _, _ = register_and_login(client)
    resp = client.put(
        "/api/v1/profile",
        headers={"Authorization": f"Bearer {token}"},
        json={
            "full_name": "Aarav Rajesh Patil",
            "admission_year": 2025,
            "graduation_year": 2022,
        },
    )
    assert resp.status_code == 422
