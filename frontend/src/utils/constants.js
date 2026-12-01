export const DOCUMENT_CATEGORIES = [
  { value: 'aadhaar', label: 'Aadhaar Card' },
  { value: 'income_certificate', label: 'Income Certificate' },
  { value: 'caste_certificate', label: 'Caste Certificate' },
  { value: 'non_creamy_layer', label: 'Non-Creamy Layer Certificate' },
  { value: 'domicile_certificate', label: 'Domicile Certificate' },
  { value: 'ssc_marksheet', label: 'SSC Marksheet (10th)' },
  { value: 'hsc_marksheet', label: 'HSC Marksheet (12th)' },
  { value: 'admission_document', label: 'College Admission Document' },
  { value: 'bank_document', label: 'Bank Passbook / Mandate Document' },
  { value: 'admission_receipt', label: 'Fee / Admission Receipt' },
  { value: 'other', label: 'Other Supporting Document' },
];

export const DOCUMENT_STATUSES = {
  PASSED: 'passed',
  NEEDS_ATTENTION: 'needs_attention',
  UPLOADED: 'uploaded',
  PROCESSING: 'processing',
  PENDING: 'pending',
  MISSING: 'missing',
  FAILED: 'failed',
};

export const DOCUMENT_STATUS_META = {
  passed: {
    label: 'Preliminary Checks Passed',
    shortLabel: 'Checked',
    tone: 'success',
  },
  needs_attention: {
    label: 'Needs Attention',
    shortLabel: 'Needs Attention',
    tone: 'warning',
  },
  uploaded: {
    label: 'Uploaded',
    shortLabel: 'Uploaded',
    tone: 'info',
  },
  processing: {
    label: 'Processing',
    shortLabel: 'Processing',
    tone: 'info',
  },
  pending: {
    label: 'Pending Check',
    shortLabel: 'Pending',
    tone: 'neutral',
  },
  missing: {
    label: 'Missing',
    shortLabel: 'Missing',
    tone: 'error',
  },
  failed: {
    label: 'Unable to Check',
    shortLabel: 'Failed',
    tone: 'error',
  },
};

export const CHECKLIST_STATUSES = {
  COMPLETE: 'complete',
  UPLOADED: 'uploaded',
  NEEDS_ATTENTION: 'needs_attention',
  MISSING: 'missing',
  NOT_APPLICABLE: 'not_applicable',
};

export const APPLICATION_STATUSES = {
  DRAFT: 'draft',
  IN_PROGRESS: 'in_progress',
  READY_FOR_REVIEW: 'ready_for_review',
  COMPLETED_CHECKLIST: 'completed_checklist',
};

export const APPLICATION_STATUS_META = {
  draft: { label: 'Draft', tone: 'neutral' },
  in_progress: { label: 'In Progress', tone: 'info' },
  ready_for_review: { label: 'Ready for Review', tone: 'warning' },
  completed_checklist: { label: 'Completed Checklist', tone: 'success' },
};

export const ACADEMIC_YEARS = ['2026–27', '2025–26', '2024–25'];

export const SCHOLARSHIP_TEMPLATES = [
  {
    id: 'tpl-edu-scholarship',
    type: 'State Educational Scholarship',
    name: 'Educational Scholarship (Post-Matric Assistance)',
    description:
      'Common document bundle for state post-matric educational scholarship and tuition fee reimbursement.',
    requirements: [
      {
        id: 'req-aadhaar',
        category: 'aadhaar',
        name: 'Aadhaar Card',
        description: 'Identity and demographic reference document (masked view in portal).',
        required: true,
      },
      {
        id: 'req-income',
        category: 'income_certificate',
        name: 'Family Income Certificate',
        description: 'Valid income certificate issued by competent revenue authority.',
        required: true,
      },
      {
        id: 'req-caste',
        category: 'caste_certificate',
        name: 'Caste Certificate',
        description: 'Category certificate required for reserved category scholarship schemes.',
        required: true,
      },
      {
        id: 'req-ssc',
        category: 'ssc_marksheet',
        name: 'SSC Marksheet (10th)',
        description: 'Secondary school board marksheet used to verify student name and date of birth.',
        required: true,
      },
      {
        id: 'req-admission-receipt',
        category: 'admission_receipt',
        name: 'Admission / Fee Receipt',
        description: 'Current academic year college admission and fee payment receipt.',
        required: true,
      },
    ],
  },
  {
    id: 'tpl-ebc-freeship',
    type: 'Fee Concession / EBC',
    name: 'Economically Backward Class (EBC) Fee Concession',
    description:
      'Typical requirement checklist for tuition and examination fee concession applications.',
    requirements: [
      {
        id: 'req-ebc-domicile',
        category: 'domicile_certificate',
        name: 'Maharashtra Domicile Certificate',
        description: 'Proof of Maharashtra state residence.',
        required: true,
      },
      {
        id: 'req-ebc-income',
        category: 'income_certificate',
        name: 'Annual Family Income Certificate',
        description: 'Current financial year family income certificate.',
        required: true,
      },
      {
        id: 'req-ebc-hsc',
        category: 'hsc_marksheet',
        name: 'HSC Marksheet (12th)',
        description: 'Previous qualifying examination marksheet.',
        required: true,
      },
      {
        id: 'req-ebc-admission',
        category: 'admission_document',
        name: 'CAP / Allotment Admission Letter',
        description: 'Centralized admission process allotment or bonafide document.',
        required: true,
      },
      {
        id: 'req-ebc-bank',
        category: 'bank_document',
        name: 'Bank Passbook Front Page',
        description: 'Student bank account page showing IFSC and account holder name.',
        required: false,
      },
    ],
  },
  {
    id: 'tpl-obc-scholarship',
    type: 'Category Scholarship',
    name: 'OBC / VJNT / SBC Post-Matric Scholarship',
    description:
      'Checklist for OBC, VJNT, and SBC students applying for post-matric educational assistance.',
    requirements: [
      {
        id: 'req-obc-caste',
        category: 'caste_certificate',
        name: 'Caste Certificate',
        description: 'Valid caste certificate issued in Maharashtra.',
        required: true,
      },
      {
        id: 'req-obc-ncl',
        category: 'non_creamy_layer',
        name: 'Non-Creamy Layer Certificate',
        description: 'Valid Non-Creamy Layer certificate for the current academic period.',
        required: true,
      },
      {
        id: 'req-obc-income',
        category: 'income_certificate',
        name: 'Income Certificate',
        description: 'Valid family income certificate.',
        required: true,
      },
      {
        id: 'req-obc-domicile',
        category: 'domicile_certificate',
        name: 'Domicile Certificate',
        description: 'Maharashtra domicile proof.',
        required: true,
      },
      {
        id: 'req-obc-receipt',
        category: 'admission_receipt',
        name: 'Current Year Fee Receipt',
        description: 'Institution fee receipt for the current academic year.',
        required: true,
      },
    ],
  },
];

export const DEVELOPMENT_DEMO_OTP = '123456';

