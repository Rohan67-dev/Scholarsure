export const API_ENDPOINTS = {
  AUTH: {
    REGISTER: '/auth/register',
    LOGIN: '/auth/login',
    VERIFY_OTP: '/auth/verify-otp',
    RESEND_OTP: '/auth/resend-otp',
    FORGOT_PASSWORD: '/auth/forgot-password',
    RESET_PASSWORD: '/auth/reset-password',
    ME: '/auth/me',
    LOGOUT: '/auth/logout',
    UPDATE_PROFILE: '/auth/profile',
    CHANGE_PASSWORD: '/auth/change-password',
    DELETE_ACCOUNT: '/auth/account',
  },
  DOCUMENTS: {
    LIST: '/documents',
    UPLOAD: '/documents/upload',
    BY_ID: (id) => `/documents/${id}`,
    REPLACE: (id) => `/documents/${id}/replace`,
    DOWNLOAD: (id) => `/documents/${id}/download`,
    VERIFY: (id) => `/documents/${id}/verify`,
    REPORT: (id) => `/documents/${id}/report`,
    COMPARE: '/documents/compare',
  },
  APPLICATIONS: {
    LIST: '/applications',
    CREATE: '/applications',
    BY_ID: (id) => `/applications/${id}`,
    CHECKLIST: (id) => `/applications/${id}/checklist`,
    CHECKLIST_ITEM: (appId, itemId) => `/applications/${appId}/checklist/${itemId}`,
  },
  NOTIFICATIONS: {
    LIST: '/notifications',
    MARK_READ: (id) => `/notifications/${id}/read`,
    MARK_ALL_READ: '/notifications/read-all',
  },
  SUPPORT: {
    SUBMIT: '/support',
  },
};

