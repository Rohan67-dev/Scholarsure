export const COMMON_PROBLEMS = [
  {
    id: 'name-mismatch',
    title: 'Name Mismatch Across Documents',
    description:
      'Small spelling differences between Aadhaar, marksheets, and income certificates can trigger review delays.',
  },
  {
    id: 'missing-docs',
    title: 'Missing Required Documents',
    description:
      'Submitting an application without a required fee receipt or supporting certificate causes avoidable back-and-forth.',
  },
  {
    id: 'expired-certs',
    title: 'Expired Certificates',
    description:
      'Income and Non-Creamy Layer certificates often have financial-year validity dates that are easy to overlook.',
  },
  {
    id: 'poor-scans',
    title: 'Poor Scan Quality',
    description:
      'Blurry photos, glare, cut-off corners, or missing back pages make official review difficult.',
  },
  {
    id: 'confusing-reqs',
    title: 'Confusing Requirements',
    description:
      'Different scholarship schemes require different document combinations depending on category and course.',
  },
];

export const HOW_IT_WORKS_STEPS = [
  {
    step: '01',
    title: 'Select your scholarship or application',
    description:
      'Choose the scheme or educational application category you are preparing for to generate a tailored document checklist.',
  },
  {
    step: '02',
    title: 'Upload your documents',
    description:
      'Upload PDF, JPG, or PNG scans into organized categories with clear format and readability guidelines.',
  },
  {
    step: '03',
    title: 'Review potential issues',
    description:
      'Inspect preliminary readability checks, extracted fields, expiry dates, and cross-document name comparisons.',
  },
  {
    step: '04',
    title: 'Complete your checklist',
    description:
      'Track missing items and resolve flagged discrepancies before submitting on your official scholarship portal.',
  },
];

export const PLATFORM_FEATURES = [
  {
    id: 'checklist',
    title: 'Document Checklist',
    description:
      'Scheme-based checklist that tracks required, uploaded, missing, and attention-needed documents.',
  },
  {
    id: 'upload',
    title: 'Upload and Organization',
    description:
      'Keep your academic and identity documents categorized in one structured student workspace.',
  },
  {
    id: 'prelim-checks',
    title: 'Preliminary Document Checks',
    description:
      'Check scan legibility, completeness, and extracted certificate fields before submission.',
  },
  {
    id: 'comparison',
    title: 'Cross-Document Comparison',
    description:
      'Compare names, dates of birth, and guardian names side-by-side across uploaded documents.',
  },
  {
    id: 'missing-info',
    title: 'Missing Information Detection',
    description:
      'Spot missing application documents or incomplete extracted fields with clear next-step suggestions.',
  },
  {
    id: 'expiry',
    title: 'Expiry Reminders',
    description:
      'Track certificate validity dates for time-bound documents like Income and Non-Creamy Layer certificates.',
  },
  {
    id: 'readiness',
    title: 'Application Readiness Tracking',
    description:
      'View a clear readiness summary for each application so you know what still needs review.',
  },
];

export const SUPPORTED_DOCUMENTS = [
  { name: 'Aadhaar', note: 'Demographic and name reference (sensitive digits masked in view).' },
  { name: 'Income Certificate', note: 'Checks extracted applicant name, issue date, and validity period.' },
  { name: 'Caste Certificate', note: 'Checks readability, applicant name consistency, and issue details.' },
  { name: 'Non-Creamy Layer Certificate', note: 'Tracks validity period and name spelling consistency.' },
  { name: 'Domicile Certificate', note: 'Organizes Maharashtra state residence proof.' },
  { name: 'SSC Marksheet', note: 'Common reference for official student name and date of birth.' },
  { name: 'HSC Marksheet', note: 'Qualifying examination record for higher education schemes.' },
  { name: 'Bank Document', note: 'Passbook or mandate page for account holder name consistency.' },
  { name: 'Admission Receipt', note: 'Current academic year fee and enrollment confirmation.' },
  { name: 'Other Supporting Documents', note: 'Gap certificates, bonafide letters, or scheme-specific forms.' },
];

export const FAQ_ITEMS = [
  {
    question: 'What is MahaSahayak?',
    answer:
      'MahaSahayak is a student-focused document preparation and preliminary checking platform built to help students in Maharashtra organize scholarship documents, spot potential discrepancies, and track application readiness.',
  },
  {
    question: 'Is this an official government website?',
    answer:
      'No. MahaSahayak is an independent student assistance tool. It is not affiliated with MahaDBT, the Government of Maharashtra, or any official scholarship authority.',
  },
  {
    question: 'Which documents can I upload?',
    answer:
      'You can upload PDF, JPG, JPEG, and PNG files across categories including Aadhaar, Income Certificate, Caste Certificate, Non-Creamy Layer Certificate, Domicile Certificate, SSC/HSC Marksheets, Bank Documents, Admission Receipts, and other supporting documents.',
  },
  {
    question: 'How does document checking work?',
    answer:
      'Uploaded files go through preliminary readability, completeness, and field extraction checks. The platform then highlights potential mismatches, missing requirements, or expiring certificates so you can review them manually.',
  },
  {
    question: 'Does it guarantee application approval?',
    answer:
      'No. Passing preliminary checks or completing a checklist does not guarantee scholarship eligibility, document authenticity, or official application approval. Final verification is always performed by your institution and the official portal.',
  },
  {
    question: 'Are my documents stored?',
    answer:
      'In this MVP preview, mock data and session actions stay in your browser environment for demonstration. When connected to a backend, storage and retention policies apply, and you should only upload documents when needed.',
  },
  {
    question: 'Can I delete my documents?',
    answer:
      'Yes. You can replace or delete individual documents from your library at any time, or delete your account from Settings.',
  },
  {
    question: 'Is it free to use?',
    answer:
      'Yes. MahaSahayak is designed as a free preliminary assistance tool for students.',
  },
];

