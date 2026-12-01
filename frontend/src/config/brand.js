// Central configurable brand and application settings.
// Change these values or set VITE_APP_NAME / VITE_APP_TAGLINE in .env to rebrand.

export const BRAND_CONFIG = {
  appName: import.meta.env.VITE_APP_NAME || 'MahaSahayak',
  tagline: import.meta.env.VITE_APP_TAGLINE || 'Student Document Readiness Assistant',
  shortDescription:
    'Preliminary document checklist and verification assistant for students in Maharashtra preparing scholarship and educational applications.',
  supportEmail: 'support@mahasahayak.example.org',
  disclaimerShort:
    'Independent student assistance tool. Not affiliated with MahaDBT or any government department.',
  disclaimerFull:
    'MahaSahayak is an independent student support platform providing preliminary document checks and checklists only. It is not an official government portal, has no government affiliation, and does not guarantee scholarship eligibility, document authenticity, or application approval.',
  logo: {
    initials: 'MS',
    // Set imageUrl to use a custom image logo instead of the vector emblem
    imageUrl: '',
  },
};

export const UPLOAD_CONFIG = {
  maxFileSizeMB: 5,
  maxFileSizeBytes: 5 * 1024 * 1024,
  acceptedExtensions: ['.pdf', '.jpg', '.jpeg', '.png'],
  acceptedMimeTypes: ['application/pdf', 'image/jpeg', 'image/png'],
};

export const API_CONFIG = {
  baseUrl: import.meta.env.VITE_API_BASE_URL || 'http://localhost:8000/api',
  useMockApi: import.meta.env.VITE_USE_MOCK_API !== 'false',
  // Simulated network delay in milliseconds for mock mode
  mockDelayMs: 350,
};

