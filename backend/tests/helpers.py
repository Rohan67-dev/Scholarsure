"""Shared test data builders and auth helpers (kept outside conftest.py to avoid double-import)."""

import io

import pymupdf
from fastapi.testclient import TestClient
from PIL import Image, ImageDraw


def make_pdf_bytes(lines: list[str], page_count: int = 1) -> bytes:
    """Create a valid PDF document with embedded text lines for testing."""
    doc = pymupdf.open()
    for p in range(page_count):
        page = doc.new_page()
        y = 72
        page_lines = lines if p == 0 else [f"Page {p + 1} continuation"]
        for line in page_lines:
            page.insert_text((72, y), line, fontsize=11)
            y += 18
    data = doc.tobytes()
    doc.close()
    return data


def make_png_bytes(width: int = 800, height: int = 600, draw_text: str | None = "TEST DOC") -> bytes:
    """Create a valid PNG image with sharp contrast."""
    img = Image.new("RGB", (width, height), color=(245, 245, 245))
    draw = ImageDraw.Draw(img)
    if draw_text:
        draw.rectangle([40, 40, width - 40, height - 40], outline=(20, 20, 20), width=4)
        draw.text((60, 80), draw_text, fill=(10, 10, 10))
    buf = io.BytesIO()
    img.save(buf, format="PNG")
    return buf.getvalue()


def register_and_login(
    client: TestClient,
    full_name: str = "Aarav Rajesh Patil",
    email: str = "aarav.patil@example.com",
    password: str = "StrongPass@123",
) -> tuple[str, str, dict]:
    resp = client.post(
        "/api/v1/auth/register",
        json={
            "full_name": full_name,
            "email": email,
            "phone": "+919876543210",
            "password": password,
            "confirm_password": password,
        },
    )
    assert resp.status_code == 201, resp.text
    data = resp.json()["data"]
    return data["access_token"], data["refresh_token"], data["user"]

