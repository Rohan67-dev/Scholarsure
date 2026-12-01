# ScholarSure Backend

Independent FastAPI backend for the **Maharashtra Student Document & Scholarship Verification Platform**.

> **Important Disclaimer**: ScholarSure is an independent pre-submission assistance and document readiness verification tool. It is **not** an official Maharashtra Government or MahaDBT service and does **not** guarantee scholarship eligibility or approval. All bundled scholarship rules are clearly marked as `DEMO_RULES` for illustrative verification.

---

## Features

- **Authentication & Security**: Argon2id password hashing, JWT access tokens, rotating refresh tokens with revocation, HMAC-hashed email OTP verification & password reset, rate limiting, and sensitive-data log redaction.
- **Student Profiles**: Academic, domicile, district/taluka, category, and completion percentage tracking.
- **Document Management**: Private local storage abstraction (`StorageInterface`), magic-byte signature validation, corrupt PDF/image rejection, duplicate SHA-256 detection, page limits, secure ownership-checked downloads.
- **OCR & Extraction Pipeline**: Pillow image quality scoring & preprocessing, PyMuPDF embedded text extraction & page rendering, Tesseract OCR provider abstraction (`eng+mar` capable), structured field extraction, and masking of Aadhaar/PAN/bank account numbers.
- **Cross-Document Comparison Engine**: Transliteration-aware & fuzzy name comparison (distinguishing minor variations from major mismatches), DOB matching, address comparison, category & institution checks.
- **Verification & Reporting**: Configurable `DEMO_RULES` scholarship schemes, transparent readiness scoring with explanations, verification history, detailed reports, and PDF report export.

---

## Local Development Setup

### 1. Prerequisites
- Python 3.12+
- PostgreSQL 16+ (local or [Neon PostgreSQL](https://neon.tech))
- (Optional for raster/scanned image OCR) Tesseract OCR with `eng` and `mar` language packs

### 2. Configure Environment
```bash
cd Backend
cp .env.example .env
# Edit .env with your DATABASE_URL, JWT_SECRET_KEY, and OTP_SECRET_KEY
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Run Database Migrations
```bash
alembic upgrade head
```

### 5. Start the Backend Server
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Visit `http://localhost:8000/docs` for interactive Swagger documentation or `http://localhost:8000/api/v1/health` for health status.

---

## Running with Docker Compose

```bash
cd Backend
cp .env.example .env
docker compose up --build
```

To use **Neon PostgreSQL** instead of the local Docker PostgreSQL container, set `DATABASE_URL` in `.env` to your Neon connection string (`postgresql+psycopg2://...?sslmode=require`).

---

## Running Tests

```bash
cd Backend
python -m pytest -v
```

---

## Documentation

- [REST API Contract](docs/API_CONTRACT.md)
- [Frontend Integration Guide](docs/FRONTEND_INTEGRATION.md)

