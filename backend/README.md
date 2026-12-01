# ScholarSure / MahaSahayak Backend

Independent FastAPI backend for the **Maharashtra Student Document & Scholarship Verification Platform** (`backend/` on branch `Backend`).

> **Important Disclaimer**: ScholarSure is an independent pre-submission assistance and document readiness verification tool. It is **not** an official Maharashtra Government or MahaDBT service and does **not** guarantee scholarship eligibility or approval. All bundled scholarship rules are clearly marked as `DEMO_RULES` for illustrative verification.

---

## Architecture Overview

```text
backend/
├── app/
│   ├── main.py                  # FastAPI entrypoint, CORS, middleware, exception handlers
│   ├── core/                    # Settings, security (Argon2/JWT/OTP), logging, rate limits
│   ├── api/                     # Versioned REST routers (/api/v1) & auth dependencies
│   ├── models/                  # SQLAlchemy 2.0 ORM models
│   ├── schemas/                 # Pydantic v2 request/response schemas
│   ├── repositories/            # Data access layer
│   ├── services/                # Business logic (auth, OCR, comparison, verification, reports)
│   ├── processors/              # Image preprocessing, PyMuPDF PDF parser, Tesseract OCR, extractor
│   ├── rules/                   # Document registry, expiry, comparison & DEMO_RULES schemes
│   ├── storage/                 # StorageInterface + private LocalStorage
│   └── utils/                   # Validators, date parsing, magic-byte file checks, masking
├── migrations/                  # Alembic migrations
├── tests/                       # Pytest unit & integration tests
├── uploads/                     # Private local upload storage (git-ignored)
├── Dockerfile
├── docker-compose.yml
├── alembic.ini
├── pytest.ini
├── requirements.txt
└── .env.example
```

---

## Framework & Dependencies

- **Framework**: FastAPI, Uvicorn, Pydantic v2 (`pydantic-settings`)
- **Database & Migrations**: SQLAlchemy 2.x, Alembic, PostgreSQL (`psycopg2-binary`, Neon compatible)
- **Authentication**: Argon2id (`argon2-cffi`), JWT (`python-jose`), rotating refresh tokens, HMAC-hashed email OTPs
- **Document & OCR Pipeline**: Pillow, NumPy, PyMuPDF (`pymupdf`), `pytesseract`, `rapidfuzz`, ReportLab (`reportlab`)
- **Testing**: Pytest, `httpx` / FastAPI `TestClient`

---

## Local Development Setup

### 1. Navigate to the Backend Directory
```bash
cd backend
```

### 2. Create & Activate a Virtual Environment (Recommended)
```bash
python -m venv .venv
# Windows PowerShell:
.\.venv\Scripts\Activate.ps1
# macOS/Linux:
source .venv/bin/activate
```

### 3. Install Dependencies
```bash
pip install -r requirements.txt
```

### 4. Configure Environment Variables
```bash
cp .env.example .env
# Edit .env with your DATABASE_URL, JWT_SECRET_KEY, and OTP_SECRET_KEY
```

### 5. Database Setup & Migrations
Configure `DATABASE_URL` in `backend/.env` for either local PostgreSQL or Neon PostgreSQL (`postgresql+psycopg2://...?sslmode=require`), then run:
```bash
alembic upgrade head
```

### 6. Start the Development Server
```bash
uvicorn app.main:app --reload --host 0.0.0.0 --port 8000
```

Interactive OpenAPI documentation is available at:
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`
- Health Check: `http://localhost:8000/api/v1/health`

---

## Running with Docker Compose

```bash
cd backend
cp .env.example .env
docker compose up --build
```

To connect Docker to **Neon PostgreSQL** instead of the local Postgres container, set `DATABASE_URL` in `backend/.env`.

---

## Running Tests

```bash
cd backend
python -m pytest -v
```

---

## API Documentation & Frontend Integration

- [REST API Contract](../docs/API_CONTRACT.md)
- [Frontend Integration Guide](../docs/FRONTEND_INTEGRATION.md)
