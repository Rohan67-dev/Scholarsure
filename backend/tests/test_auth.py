"""Authentication and session security integration tests."""

import re
from datetime import timedelta

from fastapi.testclient import TestClient

from app.core.security import create_access_token
from app.services.email_service import MockEmailProvider, get_email_provider
from tests.helpers import register_and_login


def test_register_success_and_email_otp_verification(client: TestClient):
    access_token, _, user = register_and_login(client)
    assert user["email_verified"] is False
    assert user["email"] == "aarav.patil@example.com"

    provider = get_email_provider()
    assert isinstance(provider, MockEmailProvider)
    assert len(provider.outbox) == 1
    match = re.search(r"\b(\d{6})\b", provider.outbox[0].body_text)
    assert match is not None
    otp = match.group(1)

    verify_resp = client.post(
        "/api/v1/auth/verify-email",
        json={"email": "aarav.patil@example.com", "otp": otp},
    )
    assert verify_resp.status_code == 200
    assert verify_resp.json()["data"]["email_verified"] is True

    me_resp = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {access_token}"})
    assert me_resp.status_code == 200
    assert me_resp.json()["data"]["email_verified"] is True


def test_duplicate_email_registration_rejected(client: TestClient):
    register_and_login(client, email="dup@example.com")
    resp = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Another Student",
            "email": "DUP@example.com",
            "password": "StrongPass@123",
            "confirm_password": "StrongPass@123",
        },
    )
    assert resp.status_code == 409
    body = resp.json()
    assert body["success"] is False
    assert body["errors"][0]["code"] == "EMAIL_ALREADY_REGISTERED"


def test_invalid_email_and_weak_password(client: TestClient):
    invalid_email_resp = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Test User",
            "email": "not-an-email",
            "password": "StrongPass@123",
            "confirm_password": "StrongPass@123",
        },
    )
    assert invalid_email_resp.status_code == 422

    weak_pw_resp = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": "Test User",
            "email": "weak@example.com",
            "password": "password",
            "confirm_password": "password",
        },
    )
    assert weak_pw_resp.status_code == 422
    assert weak_pw_resp.json()["errors"][0]["code"] == "WEAK_PASSWORD"


def test_login_success_and_incorrect_password(client: TestClient):
    register_and_login(client, email="login@example.com")

    bad_resp = client.post(
        "/api/v1/auth/login",
        json={"email": "login@example.com", "password": "WrongPassword@1"},
    )
    assert bad_resp.status_code == 401

    good_resp = client.post(
        "/api/v1/auth/login",
        json={"email": "login@example.com", "password": "StrongPass@123"},
    )
    assert good_resp.status_code == 200
    assert "access_token" in good_resp.json()["data"]


def test_expired_token_and_unauthorized_access(client: TestClient):
    unauth = client.get("/api/v1/auth/me")
    assert unauth.status_code == 401

    _, _, user = register_and_login(client, email="expired@example.com")
    expired_token, _ = create_access_token(
        user_id=user["id"],
        email=user["email"],
        expires_delta=timedelta(seconds=-10),
    )
    resp = client.get("/api/v1/auth/me", headers={"Authorization": f"Bearer {expired_token}"})
    assert resp.status_code == 401
    assert resp.json()["errors"][0]["code"] == "INVALID_TOKEN"


def test_refresh_token_rotation_and_logout_revocation(client: TestClient):
    access_token, refresh_token, _ = register_and_login(client, email="refresh@example.com")

    ref_resp = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
    assert ref_resp.status_code == 200
    new_refresh = ref_resp.json()["data"]["refresh_token"]
    assert new_refresh != refresh_token

    # Old refresh token must be revoked after rotation
    reused_resp = client.post("/api/v1/auth/refresh", json={"refresh_token": refresh_token})
    assert reused_resp.status_code == 401

    # Logout revokes new refresh token
    logout_resp = client.post(
        "/api/v1/auth/logout",
        json={"refresh_token": new_refresh},
        headers={"Authorization": f"Bearer {access_token}"},
    )
    assert logout_resp.status_code == 200

    after_logout = client.post("/api/v1/auth/refresh", json={"refresh_token": new_refresh})
    assert after_logout.status_code == 401


def test_forgot_and_reset_password_flow(client: TestClient):
    register_and_login(client, email="reset@example.com")
    provider = get_email_provider()
    assert isinstance(provider, MockEmailProvider)
    provider.outbox.clear()

    fp_resp = client.post("/api/v1/auth/forgot-password", json={"email": "reset@example.com"})
    assert fp_resp.status_code == 200
    assert len(provider.outbox) == 1
    otp = re.search(r"\b(\d{6})\b", provider.outbox[0].body_text).group(1)

    rp_resp = client.post(
        "/api/v1/auth/reset-password",
        json={
            "email": "reset@example.com",
            "otp": otp,
            "new_password": "NewStrongPass@456",
            "confirm_password": "NewStrongPass@456",
        },
    )
    assert rp_resp.status_code == 200

    # Login with new password succeeds
    login_resp = client.post(
        "/api/v1/auth/login",
        json={"email": "reset@example.com", "password": "NewStrongPass@456"},
    )
    assert login_resp.status_code == 200
