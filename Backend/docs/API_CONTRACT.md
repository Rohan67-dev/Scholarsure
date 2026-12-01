# ScholarSure Backend — REST API Contract

> **Disclaimer**: ScholarSure is an independent pre-submission assistance and document verification tool. It is **not** an official Maharashtra Government or MahaDBT service and does **not** guarantee scholarship eligibility or approval.

---

## 1. Base URL & Versioning

- **Local Development Base URL**: `http://localhost:8000`
- **API Version Prefix**: `/api/v1`
- **Full Base API URL**: `http://localhost:8000/api/v1`
- **Interactive OpenAPI Docs**: `http://localhost:8000/docs` (Swagger UI), `http://localhost:8000/redoc` (ReDoc)
- **OpenAPI Schema**: `http://localhost:8000/api/v1/openapi.json`

---

## 2. Standard Response Envelope

All JSON endpoints return a consistent envelope:

### Success Response
```json
{
  "success": true,
  "message": "Human-readable status message",
  "data": {},
  "errors": null
}
```

### Error Response
```json
{
  "success": false,
  "message": "Validation failed",
  "data": null,
  "errors": [
    {
      "field": "email",
      "code": "VALIDATION_ERROR",
      "message": "Please enter a valid email address"
    }
  ]
}
```

> **Exceptions for binary endpoints**:
> - `GET /api/v1/documents/{document_id}/download` returns raw file bytes (`application/pdf`, `image/jpeg`, `image/png`) with `Content-Disposition`.
> - `POST /api/v1/reports/{report_id}/export` with `{"format": "pdf"}` returns raw `application/pdf` bytes.
> - `DELETE /api/v1/documents/{document_id}` returns `204 No Content` with an empty body.

---

## 3. HTTP Status Codes

| Code | Meaning |
|---|---|
| `200` | Success |
| `201` | Resource created |
| `202` | Accepted for reprocessing |
| `204` | Successful deletion (empty body) |
| `400` | Bad request |
| `401` | Unauthorized (missing/expired/invalid token) |
| `403` | Forbidden (account inactive or resource belongs to another user) |
| `404` | Resource not found |
| `409` | Conflict (duplicate email or duplicate document hash) |
| `413` | File too large |
| `415` | Unsupported media type or mismatched file signature |
| `422` | Validation error (schema error, corrupt PDF/image, page limit exceeded) |
| `429` | Rate limit exceeded or OTP max attempts exceeded |
| `500` | Internal server error (stack traces never exposed) |

---

## 4. Authentication & Token Storage

- **Mechanism**: JWT Bearer Access Token + opaque Refresh Token.
- **Required Header for Protected Endpoints**:
  ```
  Authorization: Bearer <access_token>
  ```
- **Recommended Frontend Token Storage**:
  - Store `access_token` in memory (React/Vue state or store) rather than `localStorage` when possible to minimize XSS exposure.
  - Store `refresh_token` in an `HttpOnly` BFF cookie if using a server-side proxy, or in secure session storage if strictly SPA-only.
  - Always clear both tokens on logout or unrecoverable `401` refresh failure.

---

## 5. CORS Settings

Configured via `ALLOWED_ORIGINS` (comma-separated).
Default allowed origins:
- `http://localhost:3000`
- `http://localhost:5173`
- `http://127.0.0.1:3000`
- `http://127.0.0.1:5173`

Allowed headers: `Authorization`, `Content-Type`, `X-Request-ID`.
Exposed headers: `X-Request-ID`, `Content-Disposition`.

---

## 6. Pagination Format

List endpoints accept `page` (default `1`) and `page_size` (default `20`, max `100`) and return:

```json
{
  "items": [],
  "pagination": {
    "page": 1,
    "page_size": 20,
    "total_items": 42,
    "total_pages": 3
  }
}
```

---

## 7. Endpoint Reference

### Health
| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/health` | No | Backend, DB, and OCR availability status |
| `GET` | `/api/v1/health/database` | No | Database connectivity check |

### Authentication
| Method | Path | Auth | Body / Notes |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | No | `{full_name, email, phone?, password, confirm_password}` -> `201` tokens + user |
| `POST` | `/api/v1/auth/login` | No | `{email, password}` -> `200` tokens + user |
| `POST` | `/api/v1/auth/refresh` | No | `{refresh_token}` -> `200` rotated tokens |
| `POST` | `/api/v1/auth/logout` | Yes | `{refresh_token?}` -> revokes token(s) |
| `POST` | `/api/v1/auth/verify-email` | No | `{email, otp}` -> verifies email |
| `POST` | `/api/v1/auth/resend-otp` | No | `{email, purpose: "verify_email" \| "reset_password"}` |
| `POST` | `/api/v1/auth/forgot-password` | No | `{email}` -> dispatches reset OTP |
| `POST` | `/api/v1/auth/reset-password` | No | `{email, otp, new_password, confirm_password}` |
| `GET` | `/api/v1/auth/me` | Yes | Current authenticated user summary |

### Users & Profile
| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/users/me` | Yes | Account metadata |
| `PATCH` | `/api/v1/users/me` | Yes | Update `full_name` / `phone` |
| `GET` | `/api/v1/profile` | Yes | Get student profile + completion summary |
| `PUT` | `/api/v1/profile` | Yes | Full profile update (`full_name` required) |
| `PATCH` | `/api/v1/profile` | Yes | Partial profile update |
| `GET` | `/api/v1/profile/completion` | Yes | Profile completion percentage and missing fields |

### Documents
Supported `category` enum values:
`aadhaar_card`, `pan_card`, `caste_certificate`, `income_certificate`, `non_creamy_layer_certificate`, `domicile_certificate`, `nationality_certificate`, `birth_certificate`, `ssc_marksheet`, `hsc_marksheet`, `college_admission_receipt`, `bonafide_certificate`, `fee_receipt`, `bank_passbook`, `disability_certificate`, `passport_photograph`, `signature`, `other`.

| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/v1/documents/upload` | Yes | `multipart/form-data`: `file`, `category`, `allow_duplicate?` -> `201` |
| `GET` | `/api/v1/documents` | Yes | Query: `category`, `processing_status`, `search`, `sort_by`, `sort_order`, `page`, `page_size` |
| `GET` | `/api/v1/documents/{document_id}` | Yes | Single document metadata + masked extracted fields |
| `GET` | `/api/v1/documents/{document_id}/download` | Yes | Binary file download |
| `DELETE` | `/api/v1/documents/{document_id}` | Yes | Delete document (`204 No Content`) |
| `POST` | `/api/v1/documents/{document_id}/reprocess` | Yes | Re-run OCR & extraction (`202 Accepted`) |
| `PATCH` | `/api/v1/documents/{document_id}/category` | Yes | `{category}` |

### Verification
| Method | Path | Auth | Description |
|---|---|---|---|
| `POST` | `/api/v1/verification/run` | Yes | `{scheme_id?, scheme_code?, document_ids?}` -> `201` |
| `GET` | `/api/v1/verification` | Yes | Paginated history (`status`, `scheme_id`, `page`, `page_size`) |
| `GET` | `/api/v1/verification/{verification_id}` | Yes | Verification detail + issues list |
| `GET` | `/api/v1/verification/{verification_id}/issues` | Yes | Filter issues (`severity`, `category`) |
| `POST` | `/api/v1/verification/{verification_id}/recheck` | Yes | Re-evaluate current documents & profile |

### Reports
| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/reports` | Yes | Paginated report summaries |
| `GET` | `/api/v1/reports/{report_id}` | Yes | Detailed report (categorized findings + disclaimer) |
| `GET` | `/api/v1/reports/{report_id}/summary` | Yes | Executive report summary |
| `POST` | `/api/v1/reports/{report_id}/export` | Yes | `{format: "pdf" \| "json"}` |

### Scholarship Rules (Schemes)
| Method | Path | Auth | Description |
|---|---|---|---|
| `GET` | `/api/v1/schemes` | No | Paginated active schemes (`search`, `category`, `page`, `page_size`) |
| `GET` | `/api/v1/schemes/{scheme_id}` | No | Scheme details (`is_demo` flag + disclaimer) |
| `GET` | `/api/v1/schemes/{scheme_id}/requirements` | No | Required & optional documents + eligibility rules |
| `GET` | `/api/v1/schemes/{scheme_id}/checklist` | Yes | Student-specific checklist matched against uploaded docs |

---

## 8. Example `curl` Requests

### Register
```bash
curl -X POST http://localhost:8000/api/v1/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "full_name": "Aarav Rajesh Patil",
    "email": "aarav@example.com",
    "phone": "+919876543210",
    "password": "StrongPass@123",
    "confirm_password": "StrongPass@123"
  }'
```

### Login
```bash
curl -X POST http://localhost:8000/api/v1/auth/login \
  -H "Content-Type: application/json" \
  -d '{"email": "aarav@example.com", "password": "StrongPass@123"}'
```

### Upload Document (Multipart)
```bash
curl -X POST http://localhost:8000/api/v1/documents/upload \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -F "category=income_certificate" \
  -F "file=@/path/to/income_certificate.pdf"
```

### Run Verification
```bash
curl -X POST http://localhost:8000/api/v1/verification/run \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"scheme_code": "DEMO_GENERAL_READINESS"}'
```

### Export PDF Report
```bash
curl -X POST http://localhost:8000/api/v1/reports/<REPORT_ID>/export \
  -H "Authorization: Bearer <ACCESS_TOKEN>" \
  -H "Content-Type: application/json" \
  -d '{"format": "pdf"}' \
  --output report.pdf
```

