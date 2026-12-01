# Frontend Integration Guide

This guide explains how the frontend branch should integrate with the ScholarSure Backend API without needing direct database access or modifying backend internals.

---

## 1. Configure the API Base URL

Expose the backend URL via a frontend environment variable (e.g., `VITE_API_BASE_URL` or `NEXT_PUBLIC_API_BASE_URL`):

```env
VITE_API_BASE_URL=http://localhost:8000/api/v1
```

All requests below are relative to this base URL.

---

## 2. Register a Student Account

Send `POST /auth/register` with `full_name`, `email`, optional `phone`, `password`, and `confirm_password`.
- Password must be 8–128 chars with at least 1 uppercase, 1 lowercase, 1 digit, and 1 special character.
- The response (`201`) immediately returns `access_token`, `refresh_token`, `expires_in`, and `user`.
- Prompt the user to enter the 6-digit OTP sent to their email via `POST /auth/verify-email` (or `POST /auth/resend-otp`).

---

## 3. Login

Send `POST /auth/login` with `{"email", "password"}`.
- Read `response.data.access_token`, `response.data.refresh_token`, and `response.data.user`.

---

## 4. Handle Access Tokens

Attach the Bearer token to every authenticated request:
```js
headers: {
  Authorization: `Bearer ${accessToken}`
}
```
Do **not** manually set `Content-Type` on `FormData` uploads — let the browser set `multipart/form-data; boundary=...`.

---

## 5. Refresh Tokens

When any API call returns HTTP `401`:
1. Call `POST /auth/refresh` with `{"refresh_token": currentRefreshToken}`.
2. Replace **both** `access_token` and `refresh_token` in client state (the backend rotates refresh tokens on every refresh).
3. Retry the original failed request once with the new `access_token`.
4. If `/auth/refresh` returns `401`, clear local session state and redirect the user to the login screen.

---

## 6. Retrieve & Update Student Profile

- Fetch profile: `GET /profile` (returns profile fields + `profile_completion.completion_percentage` and `missing_fields`).
- Partial updates (recommended for multi-step forms): `PATCH /profile`.
- Full save: `PUT /profile`.
- Progress bar widget: `GET /profile/completion`.

---

## 7. Upload Documents

Use `FormData`:
```js
const form = new FormData();
form.append("file", selectedFile);
form.append("category", selectedCategory); // e.g. "income_certificate"

const res = await fetch(`${API_BASE}/documents/upload`, {
  method: "POST",
  headers: { Authorization: `Bearer ${accessToken}` },
  body: form,
});
```
Handle `409 Conflict` (`DUPLICATE_DOCUMENT`) gracefully by informing the student the exact file was already uploaded (or allow re-upload with `allow_duplicate=true` if appropriate).
Handle `413` (oversized) and `415` (wrong file type/signature) with clear user prompts.

---

## 8. Poll Processing Status

Each document returns `processing_status`:
- `UPLOADED` / `PROCESSING`: show spinner and poll `GET /documents/{document_id}` every 2–3 seconds until terminal state.
- `PROCESSED`: ready for verification.
- `NEEDS_REVIEW`: show amber badge ("Low image quality or uncertain OCR — please inspect extracted fields").
- `FAILED`: show error badge and offer "Reprocess" (`POST /documents/{document_id}/reprocess`) or re-upload.

---

## 9. Trigger Verification

1. Fetch available rule sets via `GET /schemes` (display the `is_demo` badge and disclaimer clearly).
2. Optionally display missing items beforehand via `GET /schemes/{scheme_id}/checklist`.
3. Trigger verification:
   ```json
   POST /verification/run
   { "scheme_code": "DEMO_GENERAL_READINESS" }
   ```
   (Or pass `"scheme_id": "<uuid>"`.)

---

## 10. Display Verification Results

Render from `response.data`:
- `status`: `READY`, `READY_WITH_WARNINGS`, `ACTION_REQUIRED`, `INCOMPLETE`, `PROCESSING`, `FAILED`.
- `readiness_score` (`0` to `100`) alongside `summary.score_explanation` so the student sees *why* points were deducted.
- Always render `summary.disclaimer` visibly — never present the score as an official government approval percentage.

---

## 11. Display Issue Severity

Map `severity` to consistent UI badges:
- `CRITICAL` -> Red / Blocking badge (e.g., expired certificate, major name/DOB mismatch).
- `HIGH` -> Orange-Red / Action needed (e.g., missing required document, category mismatch).
- `MEDIUM` -> Amber / Warning (e.g., minor name variation, uncertain OCR, low quality).
- `LOW` -> Blue / Advisory (e.g., address difference between home and college).
- `INFO` -> Neutral info badge.

When `manual_review_recommended === true`, display a "Confirm manually" callout rather than treating the issue as a confirmed error.

---

## 12. Download & Export Reports

- Summary card: `GET /reports/{report_id}/summary`
- Full report view: `GET /reports/{report_id}` (displays `findings_classification`: `system_detected_problems`, `potential_problems`, `user_confirmed_information`, `manual_verification_recommendations`).
- PDF download: `POST /reports/{report_id}/export` with `{"format": "pdf"}` -> read `response.blob()` and trigger browser download.
- Original uploaded file download: `GET /documents/{document_id}/download` with `Authorization` header -> read `response.blob()`.

---

## 13. Handle Errors

Every non-2xx JSON response shares the shape:
```json
{
  "success": false,
  "message": "Top-level summary",
  "data": null,
  "errors": [
    { "field": "password", "code": "WEAK_PASSWORD", "message": "..." }
  ]
}
```
Display `errors[i].message` inline under matching form fields when `errors[i].field` is non-null, and show `message` as a toast/banner otherwise.

---

## 14. Handle Expired Sessions

- Intercept `401` responses globally in your HTTP client (Axios/Fetch wrapper).
- Attempt single-flight token refresh (`POST /auth/refresh`) so concurrent failing requests share one refresh call.
- On logout (`POST /auth/logout`), clear stored tokens and user state immediately.

