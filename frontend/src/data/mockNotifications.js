export const MOCK_NOTIFICATIONS = [
  {
    id: 'notif-1',
    type: 'potential_issue',
    title: 'Name difference found in Income Certificate',
    message:
      'Extracted name "Aarav S. Patill" differs from your Aadhaar and SSC Marksheet ("Aarav Suresh Patil"). Review before submitting.',
    read: false,
    createdAt: '2026-11-27T17:00:00.000Z',
    link: '/documents/doc-income/report',
  },
  {
    id: 'notif-2',
    type: 'missing_document',
    title: 'Admission Receipt still missing',
    message:
      'Your Educational Scholarship checklist for 2026–27 is missing the Admission Receipt requirement.',
    read: false,
    createdAt: '2026-11-27T16:50:00.000Z',
    link: '/checklist',
  },
  {
    id: 'notif-3',
    type: 'document_uploaded',
    title: 'SSC Marksheet uploaded',
    message: 'SSC_Marksheet_10th.jpg was uploaded and preliminary field extraction is ready.',
    read: true,
    createdAt: '2026-11-27T16:46:00.000Z',
    link: '/documents/doc-ssc',
  },
  {
    id: 'notif-4',
    type: 'checking_completed',
    title: 'Caste Certificate preliminary check completed',
    message: 'Caste_Certificate_Sample.pdf passed all preliminary readability and field checks.',
    read: true,
    createdAt: '2026-11-26T09:12:00.000Z',
    link: '/documents/doc-caste/report',
  },
  {
    id: 'notif-5',
    type: 'expiry_reminder',
    title: 'Income Certificate validity reminder',
    message: 'Your uploaded Income Certificate is valid until 31 Mar 2027.',
    read: true,
    createdAt: '2026-11-25T14:35:00.000Z',
    link: '/documents/doc-income',
  },
  {
    id: 'notif-6',
    type: 'checklist_update',
    title: 'Educational Scholarship checklist updated',
    message: '4 of 5 documents are uploaded. 1 item needs attention and 1 document is missing.',
    read: true,
    createdAt: '2026-11-25T14:33:00.000Z',
    link: '/applications/app-edu-2026',
  },
];

