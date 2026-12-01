import { API_CONFIG } from '../../config/brand';
import { MOCK_USER } from '../../data/mockUser';
import { MOCK_DOCUMENTS } from '../../data/mockDocuments';
import { MOCK_APPLICATIONS } from '../../data/mockApplications';
import { MOCK_NOTIFICATIONS } from '../../data/mockNotifications';
import {
  DEVELOPMENT_DEMO_OTP,
  SCHOLARSHIP_TEMPLATES,
} from '../../utils/constants';
import { getCategoryLabel } from '../../utils/formatting';

const STORAGE_KEY = 'mahasahayak_mock_db_v1';
const SESSION_KEY = 'mahasahayak_mock_session_v1';

// In-memory store for uploaded local file object URLs during active browser session
const sessionFileUrls = new Map();

function clone(data) {
  return JSON.parse(JSON.stringify(data));
}

function getInitialDb() {
  return {
    user: clone(MOCK_USER),
    documents: clone(MOCK_DOCUMENTS),
    applications: clone(MOCK_APPLICATIONS),
    notifications: clone(MOCK_NOTIFICATIONS),
    reviewedComparisons: [],
    supportTickets: [],
    simulatedErrorMode: false,
  };
}

function loadDb() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = getInitialDb();
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw);
  } catch {
    return getInitialDb();
  }
}

function saveDb(db) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
  } catch {
    // Ignore storage quota errors in restricted environments
  }
}

function getSession() {
  try {
    const raw = sessionStorage.getItem(SESSION_KEY) || localStorage.getItem(SESSION_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

function setSession(session) {
  try {
    if (!session) {
      sessionStorage.removeItem(SESSION_KEY);
      localStorage.removeItem(SESSION_KEY);
    } else {
      localStorage.setItem(SESSION_KEY, JSON.stringify(session));
    }
  } catch {
    // Ignore
  }
}

function delay(ms = API_CONFIG.mockDelayMs) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function createApiError(message, errors = {}, status = 400) {
  const err = new Error(message);
  err.errors = errors;
  err.status = status;
  return err;
}

function ok(data, message = 'Request successful') {
  return {
    success: true,
    data,
    message,
  };
}

function buildGeneratedReport(doc, db) {
  const userFullName = db.user?.fullName || 'Aarav Patil';
  const categoryLabel = getCategoryLabel(doc.category);

  // Realistic deterministic preliminary report based on filename / category
  const lowerName = (doc.name || '').toLowerCase();
  const hasBlurHint = lowerName.includes('blur') || lowerName.includes('scan_low');
  const hasMismatchHint = lowerName.includes('mismatch') || lowerName.includes('diff');

  const extractedName = hasMismatchHint
    ? `${userFullName} (Variation)`
    : userFullName;

  const status = hasBlurHint || hasMismatchHint ? 'needs_attention' : 'passed';

  const checks = [
    {
      id: 'c1',
      label: 'File readability',
      status: hasBlurHint ? 'warning' : 'passed',
      note: hasBlurHint
        ? 'Low contrast detected in parts of the scan. Please check legibility.'
        : 'Text and layout are clear and readable.',
    },
    {
      id: 'c2',
      label: 'Required fields',
      status: 'passed',
      note: `Key ${categoryLabel} fields detected.`,
    },
    {
      id: 'c3',
      label: 'Name extraction',
      status: hasMismatchHint ? 'warning' : 'passed',
      note: `Extracted: ${extractedName}.`,
    },
    {
      id: 'c4',
      label: 'Date extraction',
      status: 'passed',
      note: 'Issue date field detected.',
    },
    {
      id: 'c5',
      label: 'Certificate details',
      status: 'passed',
      note: 'Document reference structure identified.',
    },
    {
      id: 'c6',
      label: 'Document completeness',
      status: 'passed',
      note: 'Document boundaries appear complete.',
    },
    {
      id: 'c7',
      label: 'Expiry',
      status: doc.category === 'income_certificate' ? 'passed' : 'not_checked',
      note:
        doc.category === 'income_certificate'
          ? 'Validity window recorded.'
          : 'No expiry date checked for this category.',
    },
    {
      id: 'c8',
      label: 'Cross-document consistency',
      status: hasMismatchHint ? 'failed' : 'passed',
      note: hasMismatchHint
        ? 'Name variation detected compared to reference documents.'
        : 'Consistent with primary student profile name.',
    },
  ];

  const issues = [];
  if (hasBlurHint) {
    issues.push({
      id: `iss-${Date.now()}-blur`,
      severity: 'Medium',
      title: 'Scan clarity may need improvement',
      field: 'File Readability',
      explanation: 'Some regions appear slightly faint or low-contrast in preliminary review.',
      suggestedAction: 'Re-upload a sharper scan in natural lighting if text is hard to read.',
    });
  }
  if (hasMismatchHint) {
    issues.push({
      id: `iss-${Date.now()}-name`,
      severity: 'High',
      title: 'Potential name discrepancy detected',
      field: 'Applicant Name',
      explanation: `The extracted name differs from "${userFullName}" on your reference document.`,
      suggestedAction: 'Verify the spelling on the original certificate before submitting.',
    });
  }

  return {
    status,
    extractedData: {
      fullName: extractedName,
      dateOfBirth: db.user?.dateOfBirth ? '14/05/2006' : null,
      guardianName: 'Suresh Patil',
      address: 'Maharashtra (Sample)',
      documentNumberMasked: `DOC-••••${String(Math.floor(1000 + Math.random() * 9000))}`,
      issueDate: new Date().toLocaleDateString('en-GB'),
      expiryDate: doc.category === 'income_certificate' ? '31/03/2027' : null,
    },
    verificationReport: {
      overallStatus:
        status === 'passed' ? 'Preliminary Checks Passed' : 'Needs Attention',
      summary:
        issues.length === 0
          ? `Your ${categoryLabel} passed basic readability and field checks. Please verify extracted details manually.`
          : `Your ${categoryLabel} was scanned, and ${issues.length} item(s) need your attention.`,
      checks,
      issues,
    },
  };
}

function syncDocumentWithChecklists(db, doc) {
  db.applications = db.applications.map((app) => {
    let changed = false;
    const updatedChecklist = app.checklist.map((item) => {
      if (item.category === doc.category && item.status !== 'not_applicable') {
        changed = true;
        const nextStatus =
          doc.status === 'passed'
            ? 'complete'
            : doc.status === 'needs_attention'
            ? 'needs_attention'
            : 'uploaded';
        return {
          ...item,
          status: nextStatus,
          documentId: doc.id,
          issueNote:
            doc.status === 'needs_attention'
              ? doc.verificationReport?.issues?.[0]?.title || 'Review recommended.'
              : null,
        };
      }
      return item;
    });

    if (!changed) return app;

    const applicable = updatedChecklist.filter((i) => i.status !== 'not_applicable');
    const allComplete =
      applicable.length > 0 &&
      applicable.every((i) => i.status === 'complete' || i.status === 'uploaded');
    const hasIssues = applicable.some((i) => i.status === 'needs_attention');
    const hasMissing = applicable.some((i) => i.status === 'missing');

    let nextAppStatus = 'in_progress';
    if (!hasMissing && !hasIssues && allComplete) {
      nextAppStatus = 'completed_checklist';
    } else if (!hasMissing && hasIssues) {
      nextAppStatus = 'ready_for_review';
    }

    return {
      ...app,
      checklist: updatedChecklist,
      status: nextAppStatus,
      updatedAt: new Date().toISOString(),
    };
  });
}

function detachDocumentFromChecklists(db, docId) {
  db.applications = db.applications.map((app) => {
    let changed = false;
    const updatedChecklist = app.checklist.map((item) => {
      if (item.documentId === docId) {
        changed = true;
        return {
          ...item,
          documentId: null,
          status: item.status === 'not_applicable' ? 'not_applicable' : 'missing',
          issueNote: 'Document was removed. Upload a replacement if required.',
        };
      }
      return item;
    });
    if (!changed) return app;
    return {
      ...app,
      checklist: updatedChecklist,
      status: 'in_progress',
      updatedAt: new Date().toISOString(),
    };
  });
}

export const mockApi = {
  // Utilities
  async resetDemoData() {
    await delay(200);
    const fresh = getInitialDb();
    saveDb(fresh);
    sessionFileUrls.forEach((url) => URL.revokeObjectURL(url));
    sessionFileUrls.clear();
    const session = getSession();
    if (session) {
      setSession({ ...session, userId: fresh.user.id });
    }
    return ok(fresh.user, 'Demo data has been reset to default.');
  },

  setSimulatedErrorMode(enabled) {
    const db = loadDb();
    db.simulatedErrorMode = Boolean(enabled);
    saveDb(db);
  },

  // Auth
  async login({ identifier, password }) {
    await delay();
    const db = loadDb();
    if (db.simulatedErrorMode) {
      throw createApiError('Simulated network error while signing in.', {}, 503);
    }
    if (!identifier || !password) {
      throw createApiError('Email/mobile and password are required.', {
        identifier: !identifier ? 'Required' : undefined,
        password: !password ? 'Required' : undefined,
      });
    }
    if (password.length < 4) {
      throw createApiError('Incorrect credentials. Please check your email/mobile and password.', {
        password: 'Invalid password',
      }, 401);
    }

    const token = `mock-token-${Date.now()}`;
    setSession({ token, userId: db.user.id });
    return ok({ token, user: db.user }, 'Signed in successfully.');
  },

  async demoLogin() {
    await delay(250);
    const db = loadDb();
    const token = `mock-demo-token-${Date.now()}`;
    setSession({ token, userId: db.user.id });
    return ok({ token, user: db.user }, 'Signed in with demo student profile.');
  },

  async register({ fullName, email, mobile }) {
    await delay();
    const db = loadDb();
    if (db.simulatedErrorMode) {
      throw createApiError('Simulated server error during registration.', {}, 503);
    }

    const newUser = {
      ...clone(MOCK_USER),
      id: `usr-${Date.now()}`,
      fullName: fullName.trim(),
      email: email.trim(),
      mobile: mobile.trim(),
      college: '',
      university: '',
      course: '',
      currentAcademicYear: '',
      admissionType: '',
      preferredScholarship: '',
      scholarshipAcademicYear: '2026–27',
      onboardingCompleted: false,
      createdAt: new Date().toISOString(),
    };

    // Start new registrant with clean empty documents/applications unless they load demo data
    const cleanDb = {
      user: newUser,
      documents: [],
      applications: [],
      notifications: [
        {
          id: `notif-welcome-${Date.now()}`,
          type: 'checklist_update',
          title: 'Welcome to MahaSahayak',
          message: 'Complete your onboarding profile and create a scholarship checklist to begin.',
          read: false,
          createdAt: new Date().toISOString(),
          link: '/dashboard',
        },
      ],
      reviewedComparisons: [],
      supportTickets: [],
      simulatedErrorMode: false,
    };
    saveDb(cleanDb);

    return ok(
      {
        pendingVerification: true,
        identifier: mobile || email,
        expiresInSeconds: 180,
      },
      'Account created. Please verify the 6-digit OTP.'
    );
  },

  async verifyOtp({ identifier, otp, purpose = 'register' }) {
    await delay();
    if (!otp || otp.length !== 6) {
      throw createApiError('Please enter the complete 6-digit OTP.', { otp: 'Invalid OTP' }, 400);
    }
    if (otp === '000000') {
      throw createApiError('This OTP has expired. Please request a new code.', { otp: 'Expired' }, 410);
    }
    if (otp !== DEVELOPMENT_DEMO_OTP) {
      throw createApiError('The OTP you entered is incorrect. Please check and try again.', {
        otp: 'Incorrect OTP',
      }, 400);
    }

    const db = loadDb();
    if (purpose === 'register' || purpose === 'login') {
      const token = `mock-token-${Date.now()}`;
      setSession({ token, userId: db.user.id });
      return ok({ token, user: db.user, verified: true, identifier }, 'OTP verified successfully.');
    }

    return ok({ verified: true, resetToken: `reset-${Date.now()}`, identifier }, 'OTP verified.');
  },

  async resendOtp({ identifier }) {
    await delay(250);
    return ok({ identifier, expiresInSeconds: 180 }, 'A new verification code has been sent.');
  },

  async forgotPassword({ identifier }) {
    await delay();
    return ok(
      { identifier, expiresInSeconds: 180 },
      'If an account matches those details, a verification code has been sent.'
    );
  },

  async resetPassword({ password }) {
    await delay();
    if (!password || password.length < 8) {
      throw createApiError('Password does not meet minimum requirements.', {}, 400);
    }
    return ok({ reset: true }, 'Your password has been updated. You can now sign in.');
  },

  async getCurrentUser() {
    await delay(150);
    const session = getSession();
    if (!session) {
      return ok(null, 'No active session.');
    }
    const db = loadDb();
    return ok({ token: session.token, user: db.user }, 'Session restored.');
  },

  async logout() {
    await delay(150);
    setSession(null);
    return ok({ loggedOut: true }, 'Signed out successfully.');
  },

  async updateProfile(updates) {
    await delay();
    const db = loadDb();
    db.user = {
      ...db.user,
      ...updates,
      preferences: {
        ...db.user.preferences,
        ...(updates.preferences || {}),
      },
    };
    saveDb(db);
    return ok(db.user, 'Profile updated.');
  },

  async changePassword({ currentPassword, newPassword }) {
    await delay();
    if (!currentPassword || !newPassword) {
      throw createApiError('Please provide both current and new passwords.', {}, 400);
    }
    return ok({ updated: true }, 'Password changed successfully.');
  },

  async deleteAccount() {
    await delay(400);
    setSession(null);
    localStorage.removeItem(STORAGE_KEY);
    return ok({ deleted: true }, 'Your mock account and local data have been deleted.');
  },

  // Documents
  async getDocuments(filters = {}) {
    await delay(220);
    const db = loadDb();
    if (db.simulatedErrorMode) {
      throw createApiError('Unable to load documents right now.', {}, 503);
    }
    let list = db.documents.map((doc) => ({
      ...doc,
      previewUrl: sessionFileUrls.get(doc.id) || doc.previewUrl || null,
    }));

    if (filters.status && filters.status !== 'all') {
      list = list.filter((d) => d.status === filters.status);
    }
    if (filters.category && filters.category !== 'all') {
      list = list.filter((d) => d.category === filters.category);
    }
    if (filters.search) {
      const q = filters.search.toLowerCase();
      list = list.filter(
        (d) =>
          d.name.toLowerCase().includes(q) ||
          getCategoryLabel(d.category).toLowerCase().includes(q)
      );
    }
    return ok(list, 'Documents fetched.');
  },

  async getDocumentById(id) {
    await delay(180);
    const db = loadDb();
    const doc = db.documents.find((d) => d.id === id);
    if (!doc) {
      throw createApiError('Document not found.', {}, 404);
    }
    return ok(
      {
        ...doc,
        previewUrl: sessionFileUrls.get(doc.id) || doc.previewUrl || null,
      },
      'Document loaded.'
    );
  },

  async uploadDocument({ file, category, applicationId }) {
    await delay(300);
    const db = loadDb();
    if (!file || !category) {
      throw createApiError('File and document category are required.', {}, 400);
    }

    const id = `doc-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
    if (typeof URL !== 'undefined' && file instanceof Blob) {
      sessionFileUrls.set(id, URL.createObjectURL(file));
    }

    const baseDoc = {
      id,
      name: file.name,
      category,
      status: 'processing',
      fileSize: file.size,
      mimeType: file.type || 'application/pdf',
      pageCount: 1,
      uploadedAt: new Date().toISOString(),
      lastCheckedAt: new Date().toISOString(),
      expiryDate: category === 'income_certificate' ? '2027-03-31' : null,
      applicationIds: applicationId ? [applicationId] : [],
      previewUrl: sessionFileUrls.get(id) || null,
    };

    const generated = buildGeneratedReport(baseDoc, db);
    const newDoc = {
      ...baseDoc,
      status: generated.status,
      extractedData: generated.extractedData,
      verificationReport: generated.verificationReport,
    };

    db.documents.unshift(newDoc);
    syncDocumentWithChecklists(db, newDoc);

    db.notifications.unshift({
      id: `notif-${Date.now()}`,
      type: newDoc.status === 'needs_attention' ? 'potential_issue' : 'document_uploaded',
      title:
        newDoc.status === 'needs_attention'
          ? `Review needed for ${getCategoryLabel(category)}`
          : `${getCategoryLabel(category)} uploaded`,
      message:
        newDoc.status === 'needs_attention'
          ? `${file.name} was checked and has items requiring manual review.`
          : `${file.name} completed preliminary checks.`,
      read: false,
      createdAt: new Date().toISOString(),
      link: `/documents/${newDoc.id}/report`,
    });

    if (db.applications.length > 0) {
      const targetApp = db.applications[0];
      targetApp.activity.unshift({
        id: `act-${Date.now()}`,
        type: newDoc.status === 'needs_attention' ? 'issue' : 'upload',
        title: `${getCategoryLabel(category)} uploaded`,
        description: `${file.name} added (${newDoc.verificationReport.overallStatus}).`,
        timestamp: new Date().toISOString(),
      });
    }

    saveDb(db);
    return ok(newDoc, 'Document uploaded successfully.');
  },

  async replaceDocument(id, { file }) {
    await delay(300);
    const db = loadDb();
    const index = db.documents.findIndex((d) => d.id === id);
    if (index === -1) {
      throw createApiError('Document not found.', {}, 404);
    }

    const oldDoc = db.documents[index];
    if (sessionFileUrls.has(id)) {
      URL.revokeObjectURL(sessionFileUrls.get(id));
    }
    if (typeof URL !== 'undefined' && file instanceof Blob) {
      sessionFileUrls.set(id, URL.createObjectURL(file));
    }

    const updatedBase = {
      ...oldDoc,
      name: file.name,
      fileSize: file.size,
      mimeType: file.type || oldDoc.mimeType,
      uploadedAt: new Date().toISOString(),
      lastCheckedAt: new Date().toISOString(),
      previewUrl: sessionFileUrls.get(id) || null,
    };

    const generated = buildGeneratedReport(updatedBase, db);
    const updatedDoc = {
      ...updatedBase,
      status: generated.status,
      extractedData: generated.extractedData,
      verificationReport: generated.verificationReport,
    };

    db.documents[index] = updatedDoc;
    syncDocumentWithChecklists(db, updatedDoc);

    db.notifications.unshift({
      id: `notif-${Date.now()}`,
      type: 'checking_completed',
      title: `${getCategoryLabel(updatedDoc.category)} replaced and rechecked`,
      message: `${file.name} replaced the previous file. Preliminary checks updated.`,
      read: false,
      createdAt: new Date().toISOString(),
      link: `/documents/${updatedDoc.id}/report`,
    });

    saveDb(db);
    return ok(updatedDoc, 'Document replaced and rechecked.');
  },

  async deleteDocument(id) {
    await delay(250);
    const db = loadDb();
    const doc = db.documents.find((d) => d.id === id);
    if (!doc) {
      throw createApiError('Document not found.', {}, 404);
    }
    if (sessionFileUrls.has(id)) {
      URL.revokeObjectURL(sessionFileUrls.get(id));
      sessionFileUrls.delete(id);
    }
    db.documents = db.documents.filter((d) => d.id !== id);
    detachDocumentFromChecklists(db, id);
    saveDb(db);
    return ok({ id }, 'Document deleted.');
  },

  async downloadDocument(id) {
    await delay(150);
    const db = loadDb();
    const doc = db.documents.find((d) => d.id === id);
    if (!doc) {
      throw createApiError('Document not found.', {}, 404);
    }
    const url = sessionFileUrls.get(id);
    return ok(
      {
        fileName: doc.name,
        url: url || null,
        isMockSample: !url,
      },
      'Download details ready.'
    );
  },

  // Verification & Comparison
  async verifyDocument(id) {
    await delay(450);
    const db = loadDb();
    const index = db.documents.findIndex((d) => d.id === id);
    if (index === -1) {
      throw createApiError('Document not found.', {}, 404);
    }
    const doc = db.documents[index];
    const nextStatus = doc.status === 'uploaded' ? 'passed' : doc.status;
    const updatedDoc = {
      ...doc,
      status: nextStatus,
      lastCheckedAt: new Date().toISOString(),
      verificationReport: {
        ...doc.verificationReport,
        overallStatus:
          nextStatus === 'needs_attention'
            ? 'Needs Attention'
            : 'Preliminary Checks Passed',
      },
    };
    db.documents[index] = updatedDoc;
    syncDocumentWithChecklists(db, updatedDoc);
    saveDb(db);
    return ok(updatedDoc, 'Preliminary check completed.');
  },

  async getVerificationReport(id) {
    await delay(200);
    const db = loadDb();
    const doc = db.documents.find((d) => d.id === id);
    if (!doc) {
      throw createApiError('Verification report not found.', {}, 404);
    }
    return ok(
      {
        document: {
          ...doc,
          previewUrl: sessionFileUrls.get(doc.id) || doc.previewUrl || null,
        },
        report: doc.verificationReport,
        extractedData: doc.extractedData,
      },
      'Verification report fetched.'
    );
  },

  async compareDocuments(documentIds = []) {
    await delay(250);
    const db = loadDb();
    const selected =
      documentIds.length > 0
        ? db.documents.filter((d) => documentIds.includes(d.id))
        : db.documents;

    const referenceDoc =
      selected.find((d) => d.category === 'aadhaar') ||
      selected.find((d) => d.category === 'ssc_marksheet') ||
      selected[0];

    const refName = referenceDoc?.extractedData?.fullName || '';
    const refDob = referenceDoc?.extractedData?.dateOfBirth || '';
    const refGuardian = referenceDoc?.extractedData?.guardianName || '';

    const rows = selected.map((doc) => {
      const ext = doc.extractedData || {};
      const nameStatus = !ext.fullName
        ? 'missing'
        : doc.id === referenceDoc?.id
        ? 'reference'
        : ext.fullName.toLowerCase() === refName.toLowerCase()
        ? 'match'
        : 'review';

      const dobStatus = !ext.dateOfBirth
        ? 'missing'
        : !refDob
        ? 'not_available'
        : doc.id === referenceDoc?.id
        ? 'reference'
        : ext.dateOfBirth === refDob
        ? 'match'
        : 'review';

      const guardianStatus = !ext.guardianName
        ? 'missing'
        : !refGuardian
        ? 'not_available'
        : doc.id === referenceDoc?.id
        ? 'reference'
        : ext.guardianName.toLowerCase() === refGuardian.toLowerCase()
        ? 'match'
        : 'review';

      return {
        documentId: doc.id,
        documentName: doc.name,
        category: doc.category,
        categoryLabel: getCategoryLabel(doc.category),
        fields: {
          fullName: { value: ext.fullName || null, status: nameStatus },
          dateOfBirth: { value: ext.dateOfBirth || null, status: dobStatus },
          guardianName: { value: ext.guardianName || null, status: guardianStatus },
          address: {
            value: ext.address || null,
            status: ext.address ? 'available' : 'missing',
          },
          issueDate: {
            value: ext.issueDate || null,
            status: ext.issueDate ? 'available' : 'missing',
          },
          expiryDate: {
            value: ext.expiryDate || null,
            status: ext.expiryDate ? 'available' : 'missing',
          },
        },
      };
    });

    return ok(
      {
        referenceDocumentId: referenceDoc?.id || null,
        referenceDocumentName: referenceDoc ? getCategoryLabel(referenceDoc.category) : null,
        rows,
        reviewedKeys: db.reviewedComparisons || [],
      },
      'Cross-document comparison ready.'
    );
  },

  async markComparisonReviewed(comparisonKey) {
    await delay(150);
    const db = loadDb();
    if (!db.reviewedComparisons.includes(comparisonKey)) {
      db.reviewedComparisons.push(comparisonKey);
      saveDb(db);
    }
    return ok(db.reviewedComparisons, 'Marked as reviewed.');
  },

  // Applications & Checklists
  async getApplications() {
    await delay(220);
    const db = loadDb();
    return ok(db.applications, 'Applications fetched.');
  },

  async getApplicationById(id) {
    await delay(180);
    const db = loadDb();
    const app = db.applications.find((a) => a.id === id);
    if (!app) {
      throw createApiError('Application not found.', {}, 404);
    }
    return ok(app, 'Application details fetched.');
  },

  async createApplication({ templateId, name, schemeType, academicYear, notes }) {
    await delay(300);
    const db = loadDb();
    const template =
      SCHOLARSHIP_TEMPLATES.find((t) => t.id === templateId) || SCHOLARSHIP_TEMPLATES[0];

    const checklist = template.requirements.map((req, idx) => {
      const existingDoc = db.documents.find((d) => d.category === req.category);
      let status = 'missing';
      let issueNote = existingDoc ? null : 'Required document has not been uploaded yet.';
      if (existingDoc) {
        status =
          existingDoc.status === 'passed'
            ? 'complete'
            : existingDoc.status === 'needs_attention'
            ? 'needs_attention'
            : 'uploaded';
        if (existingDoc.status === 'needs_attention') {
          issueNote =
            existingDoc.verificationReport?.issues?.[0]?.title || 'Manual review needed.';
        }
      }
      return {
        id: `chk-${Date.now()}-${idx}`,
        requirementId: req.id,
        name: req.name,
        category: req.category,
        description: req.description,
        required: req.required,
        status,
        documentId: existingDoc ? existingDoc.id : null,
        issueNote,
      };
    });

    const newApp = {
      id: `app-${Date.now()}`,
      templateId: template.id,
      name: name || template.name,
      schemeType: schemeType || template.type,
      academicYear: academicYear || '2026–27',
      status: 'in_progress',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      notes: notes || '',
      checklist,
      activity: [
        {
          id: `act-${Date.now()}`,
          type: 'created',
          title: 'Application checklist created',
          description: `${name || template.name} (${academicYear}) initialized with ${checklist.length} requirements.`,
          timestamp: new Date().toISOString(),
        },
      ],
    };

    db.applications.unshift(newApp);
    db.notifications.unshift({
      id: `notif-${Date.now()}`,
      type: 'checklist_update',
      title: `New checklist created: ${newApp.name}`,
      message: `${checklist.length} requirements configured for ${newApp.academicYear}.`,
      read: false,
      createdAt: new Date().toISOString(),
      link: `/applications/${newApp.id}`,
    });

    saveDb(db);
    return ok(newApp, 'Application created.');
  },

  async updateApplication(id, updates) {
    await delay(200);
    const db = loadDb();
    const index = db.applications.findIndex((a) => a.id === id);
    if (index === -1) {
      throw createApiError('Application not found.', {}, 404);
    }
    db.applications[index] = {
      ...db.applications[index],
      ...updates,
      updatedAt: new Date().toISOString(),
    };
    saveDb(db);
    return ok(db.applications[index], 'Application updated.');
  },

  async deleteApplication(id) {
    await delay(200);
    const db = loadDb();
    db.applications = db.applications.filter((a) => a.id !== id);
    saveDb(db);
    return ok({ id }, 'Application deleted.');
  },

  async getChecklist(applicationId) {
    await delay(180);
    const db = loadDb();
    const app = applicationId
      ? db.applications.find((a) => a.id === applicationId)
      : db.applications[0];
    if (!app) {
      return ok(null, 'No application checklist found.');
    }
    return ok(app, 'Checklist loaded.');
  },

  async updateChecklistItem(applicationId, itemId, updates) {
    await delay(200);
    const db = loadDb();
    const appIndex = db.applications.findIndex((a) => a.id === applicationId);
    if (appIndex === -1) {
      throw createApiError('Application not found.', {}, 404);
    }
    const app = db.applications[appIndex];
    app.checklist = app.checklist.map((item) =>
      item.id === itemId ? { ...item, ...updates } : item
    );
    app.updatedAt = new Date().toISOString();
    saveDb(db);
    return ok(app, 'Checklist item updated.');
  },

  // Notifications
  async getNotifications() {
    await delay(180);
    const db = loadDb();
    return ok(db.notifications, 'Notifications fetched.');
  },

  async markNotificationRead(id) {
    await delay(120);
    const db = loadDb();
    db.notifications = db.notifications.map((n) =>
      n.id === id ? { ...n, read: true } : n
    );
    saveDb(db);
    return ok({ id }, 'Notification marked as read.');
  },

  async markAllNotificationsRead() {
    await delay(150);
    const db = loadDb();
    db.notifications = db.notifications.map((n) => ({ ...n, read: true }));
    saveDb(db);
    return ok({ updated: true }, 'All notifications marked as read.');
  },

  // Support
  async submitSupportRequest(payload) {
    await delay(300);
    const db = loadDb();
    const ticket = {
      id: `SUP-${Date.now().toString().slice(-6)}`,
      ...payload,
      createdAt: new Date().toISOString(),
    };
    db.supportTickets.unshift(ticket);
    saveDb(db);
    return ok(ticket, 'Support request submitted. Our team will respond via email.');
  },
};

