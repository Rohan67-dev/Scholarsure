# MahaSahayak Frontend (`frontend/`)

React + Vite single-page application for the MahaSahayak student document checker and scholarship readiness platform.

## Tech Stack & Dependencies

- **React** (`^19.0.0`) & **React DOM** (`^19.0.0`)
- **Vite** (`^6.1.0`) with `@vitejs/plugin-react`
- **Tailwind CSS** (`^4.0.6`) via `@tailwindcss/vite`
- **React Router DOM** (`^7.1.5`)
- **Zustand** (`^5.0.3`)
- **React Hook Form** (`^7.54.2`), **Zod** (`^3.24.2`), `@hookform/resolvers`
- **Axios** (`^1.7.9`)
- **Lucide React** (`^0.469.0`)

## Installation

```bash
cd frontend
npm install
```

## Development & Build Commands

Start the Vite development server:

```bash
cd frontend
npm run dev
```

Run ESLint:

```bash
cd frontend
npm run lint
```

Build for production:

```bash
cd frontend
npm run build
```

Preview the production build locally:

```bash
cd frontend
npm run preview
```

## Environment Variables

Copy `.env.example` to `.env` inside `frontend/`:

```env
VITE_API_BASE_URL=http://localhost:8000/api
VITE_USE_MOCK_API=true
VITE_APP_NAME=MahaSahayak
VITE_APP_TAGLINE=Student Document Readiness Assistant
```

- `VITE_USE_MOCK_API=true`: Routes all service calls in `src/services/` to `src/services/api/mockApi.js` with `localStorage` persistence and seeded demo student data (`Aarav Patil`).
- `VITE_USE_MOCK_API=false`: Routes all service calls to `VITE_API_BASE_URL` using the Axios client in `src/services/api/apiClient.js`.

### Mock Mode Notes
- On `/login`, click **Continue as Demo Student (Aarav Patil)** for instant preview access.
- During registration or OTP flows in mock mode, use development OTP **`123456`** (or **`000000`** to test the expired OTP state).

## Backend API Integration

All network operations are isolated in `src/services/`:
- `src/services/authService.js`
- `src/services/documentService.js`
- `src/services/verificationService.js`
- `src/services/applicationService.js`
- `src/services/notificationService.js`

To connect to the real backend:
1. Set `VITE_USE_MOCK_API=false` and `VITE_API_BASE_URL` in `frontend/.env`.
2. Ensure backend routes align with `../docs/API_CONTRACT.md`.

