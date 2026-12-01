import { useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  UploadCloud,
  FileText,
  X,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Eye,
  ArrowLeft,
} from 'lucide-react';
import { UPLOAD_CONFIG } from '../../config/brand';
import { DOCUMENT_CATEGORIES } from '../../utils/constants';
import {
  createLocalFilePreview,
  formatFileSize,
  isImageFile,
  validateUploadFile,
} from '../../utils/fileUtils';
import { getCategoryLabel } from '../../utils/formatting';
import { useDocumentStore } from '../../store/documentStore';
import { useApplicationStore } from '../../store/applicationStore';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Select } from '../../components/common/Select';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { useToast } from '../../hooks/useToast';

const PROCESS_STAGES = [
  { key: 'selected', label: 'File selected' },
  { key: 'validating', label: 'File validation' },
  { key: 'uploading', label: 'Uploading' },
  { key: 'uploaded', label: 'Upload complete' },
  { key: 'processing', label: 'Processing' },
  { key: 'checking', label: 'Preliminary checking' },
  { key: 'ready', label: 'Results ready' },
];

export function DocumentUploadPage() {
  const [searchParams] = useSearchParams();
  const initialCategory = searchParams.get('category') || '';
  const toast = useToast();
  const uploadDocument = useDocumentStore((s) => s.uploadDocument);
  const fetchApplications = useApplicationStore((s) => s.fetchApplications);
  const currentApplication = useApplicationStore((s) => s.currentApplication);

  const fileInputRef = useRef(null);
  const [isDragging, setIsDragging] = useState(false);
  const [queuedFiles, setQueuedFiles] = useState([]);
  const [selectionErrors, setSelectionErrors] = useState([]);
  const [isUploading, setIsUploading] = useState(false);
  const [stageIndex, setStageIndex] = useState(-1);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [completedDocs, setCompletedDocs] = useState([]);

  const addFilesToQueue = (fileList) => {
    const incoming = Array.from(fileList || []);
    const errors = [];
    const accepted = [];

    incoming.forEach((file) => {
      const existingRaw = queuedFiles.map((q) => q.file);
      const check = validateUploadFile(file, [...existingRaw, ...accepted.map((a) => a.file)]);
      if (!check.valid) {
        errors.push(`${file.name}: ${check.error}`);
      } else {
        accepted.push({
          id: `${file.name}-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
          file,
          category: initialCategory || '',
          previewUrl: createLocalFilePreview(file),
        });
      }
    });

    setSelectionErrors(errors);
    if (accepted.length > 0) {
      setQueuedFiles((prev) => [...prev, ...accepted]);
      setStageIndex(0);
    }
  };

  const handleRemoveFile = (id) => {
    setQueuedFiles((prev) => {
      const target = prev.find((q) => q.id === id);
      if (target?.previewUrl) URL.revokeObjectURL(target.previewUrl);
      const next = prev.filter((q) => q.id !== id);
      if (next.length === 0) setStageIndex(-1);
      return next;
    });
  };

  const handleReplaceQueuedFile = (id, fileList) => {
    const newFile = fileList?.[0];
    if (!newFile) return;
    const otherFiles = queuedFiles.filter((q) => q.id !== id).map((q) => q.file);
    const check = validateUploadFile(newFile, otherFiles);
    if (!check.valid) {
      setSelectionErrors([`${newFile.name}: ${check.error}`]);
      return;
    }
    setSelectionErrors([]);
    setQueuedFiles((prev) =>
      prev.map((q) => {
        if (q.id !== id) return q;
        if (q.previewUrl) URL.revokeObjectURL(q.previewUrl);
        return {
          ...q,
          file: newFile,
          previewUrl: createLocalFilePreview(newFile),
        };
      })
    );
  };

  const handleCategoryChange = (id, category) => {
    setQueuedFiles((prev) =>
      prev.map((q) => (q.id === id ? { ...q, category } : q))
    );
  };

  const runStageStep = (idx, progress) =>
    new Promise((resolve) => {
      setStageIndex(idx);
      setUploadProgress(progress);
      setTimeout(resolve, 260);
    });

  const handleUploadAll = async () => {
    if (queuedFiles.length === 0) {
      setSelectionErrors(['Please select at least one document to upload.']);
      return;
    }

    const missingCategory = queuedFiles.some((q) => !q.category);
    if (missingCategory) {
      setSelectionErrors(['Please select a document category for each file before uploading.']);
      return;
    }

    setSelectionErrors([]);
    setIsUploading(true);
    setCompletedDocs([]);

    try {
      await runStageStep(1, 20); // File validation
      await runStageStep(2, 45); // Uploading

      const uploadedResults = [];
      for (let i = 0; i < queuedFiles.length; i += 1) {
        const item = queuedFiles[i];
        const created = await uploadDocument({
          file: item.file,
          category: item.category,
          applicationId: currentApplication?.id || null,
        });
        uploadedResults.push(created);
        setUploadProgress(45 + Math.round(((i + 1) / queuedFiles.length) * 20));
      }

      await runStageStep(3, 70); // Upload complete
      await runStageStep(4, 82); // Processing
      await runStageStep(5, 92); // Preliminary checking
      await fetchApplications();
      await runStageStep(6, 100); // Results ready

      setCompletedDocs(uploadedResults);
      setQueuedFiles([]);
      toast.success(
        uploadedResults.length === 1
          ? 'Document uploaded successfully.'
          : `${uploadedResults.length} documents uploaded successfully.`
      );
    } catch (err) {
      setSelectionErrors([err.message || 'Unable to upload document.']);
      toast.error('Unable to complete the request.');
    } finally {
      setIsUploading(false);
    }
  };

  const handleResetUploader = () => {
    setCompletedDocs([]);
    setStageIndex(-1);
    setUploadProgress(0);
    setSelectionErrors([]);
  };

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'My Documents', to: '/documents' },
          { label: 'Upload Documents' },
        ]}
      />

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-[var(--color-primary-navy)]">Upload Documents</h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Add documents for preliminary readability, completeness, and consistency checks.
          </p>
        </div>
        <Link to="/documents">
          <Button variant="outline" size="sm" leftIcon={<ArrowLeft className="h-4 w-4" />}>
            Back to My Documents
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="space-y-5 lg:col-span-8">
          {/* Upload Completed State */}
          {completedDocs.length > 0 ? (
            <Card className="space-y-5">
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[var(--color-success-light)] text-[var(--color-success)]">
                  <CheckCircle2 className="h-5 w-5" />
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-[var(--color-text-main)]">
                    Preliminary Checks Ready
                  </h3>
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    Your uploaded document(s) have been added to your library and linked to any
                    matching application checklist requirements.
                  </p>
                </div>
              </div>

              <div className="divide-y divide-[var(--color-border)] rounded-[var(--radius-md)] border border-[var(--color-border)]">
                {completedDocs.map((doc) => (
                  <div
                    key={doc.id}
                    className="flex flex-wrap items-center justify-between gap-3 p-4"
                  >
                    <div>
                      <p className="text-sm font-semibold text-[var(--color-text-main)]">
                        {getCategoryLabel(doc.category)}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">{doc.name}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <Badge tone={doc.status === 'needs_attention' ? 'warning' : 'success'}>
                        {doc.verificationReport?.overallStatus || 'Results Ready'}
                      </Badge>
                      <Link to={`/documents/${doc.id}`}>
                        <Button size="sm" variant="outline" leftIcon={<Eye className="h-3.5 w-3.5" />}>
                          View Document
                        </Button>
                      </Link>
                      <Link to={`/documents/${doc.id}/report`}>
                        <Button size="sm">View Report</Button>
                      </Link>
                    </div>
                  </div>
                ))}
              </div>

              <div className="flex flex-wrap gap-3">
                <Button variant="secondary" onClick={handleResetUploader}>
                  Upload Another
                </Button>
                <Link to="/dashboard">
                  <Button variant="outline">Return to Dashboard</Button>
                </Link>
              </div>
            </Card>
          ) : (
            <Card className="space-y-5">
              {/* Dropzone */}
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setIsDragging(false);
                  addFilesToQueue(e.dataTransfer.files);
                }}
                className={`flex flex-col items-center justify-center rounded-[var(--radius-lg)] border-2 border-dashed px-6 py-10 text-center transition-colors ${
                  isDragging
                    ? 'border-[var(--color-primary-blue)] bg-[var(--color-primary-light)]/50'
                    : 'border-[var(--color-border-strong)] bg-[var(--color-bg-main)]'
                }`}
              >
                <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-white text-[var(--color-primary-blue)] shadow-xs">
                  <UploadCloud className="h-6 w-6" aria-hidden="true" />
                </div>
                <p className="text-sm font-semibold text-[var(--color-text-main)]">
                  Drag and drop your document files here
                </p>
                <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
                  Accepted formats: PDF, JPG, JPEG, PNG · Maximum size: {UPLOAD_CONFIG.maxFileSizeMB} MB per file
                </p>
                <div className="mt-4">
                  <input
                    ref={fileInputRef}
                    type="file"
                    multiple
                    accept=".pdf,.jpg,.jpeg,.png,application/pdf,image/jpeg,image/png"
                    className="sr-only"
                    id="document-file-input"
                    onChange={(e) => {
                      addFilesToQueue(e.target.files);
                      e.target.value = '';
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isUploading}
                  >
                    Browse Files
                  </Button>
                </div>
              </div>

              {/* Validation Errors */}
              {selectionErrors.length > 0 && (
                <div
                  role="alert"
                  className="rounded-[var(--radius-md)] border border-[#f3bdb7] bg-[var(--color-error-light)] p-3.5 text-xs text-[var(--color-error)]"
                >
                  <div className="flex items-center gap-2 font-semibold">
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>Please check the selected file(s):</span>
                  </div>
                  <ul className="mt-1.5 list-disc space-y-1 pl-6">
                    {selectionErrors.map((err, i) => (
                      <li key={i}>{err}</li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Selected Files Queue */}
              {queuedFiles.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-[var(--color-text-main)]">
                    Selected Files ({queuedFiles.length})
                  </h3>

                  {queuedFiles.map((item) => (
                    <div
                      key={item.id}
                      className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white p-4"
                    >
                      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                        <div className="flex items-start gap-3 min-w-0">
                          {item.previewUrl && isImageFile(item.file.type, item.file.name) ? (
                            <img
                              src={item.previewUrl}
                              alt={`Preview of ${item.file.name}`}
                              className="h-14 w-14 shrink-0 rounded-[var(--radius-sm)] border border-[var(--color-border)] object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-[var(--radius-sm)] bg-[var(--color-primary-light)] text-[var(--color-primary-blue)]">
                              <FileText className="h-6 w-6" />
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-medium text-[var(--color-text-main)]">
                              {item.file.name}
                            </p>
                            <p className="text-xs text-[var(--color-text-secondary)]">
                              {formatFileSize(item.file.size)}
                            </p>
                            <div className="mt-2 flex flex-wrap items-center gap-2">
                              <label className="inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary-blue)] hover:underline cursor-pointer">
                                <RefreshCw className="h-3 w-3" />
                                <span>Replace</span>
                                <input
                                  type="file"
                                  accept=".pdf,.jpg,.jpeg,.png"
                                  className="sr-only"
                                  disabled={isUploading}
                                  onChange={(e) => {
                                    handleReplaceQueuedFile(item.id, e.target.files);
                                    e.target.value = '';
                                  }}
                                />
                              </label>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-start gap-2 sm:w-64">
                          <Select
                            aria-label={`Document category for ${item.file.name}`}
                            value={item.category}
                            disabled={isUploading}
                            onChange={(e) => handleCategoryChange(item.id, e.target.value)}
                            placeholder="Select document category *"
                            options={DOCUMENT_CATEGORIES}
                          />
                          <button
                            type="button"
                            onClick={() => handleRemoveFile(item.id)}
                            disabled={isUploading}
                            aria-label={`Remove ${item.file.name}`}
                            className="mt-2 rounded p-1.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-error)] cursor-pointer disabled:opacity-40"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Process Progress */}
              {stageIndex >= 0 && (
                <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-4 space-y-3">
                  <div className="flex items-center justify-between text-xs font-medium">
                    <span className="text-[var(--color-primary-navy)]">
                      {PROCESS_STAGES[stageIndex]?.label}
                    </span>
                    <span className="text-[var(--color-text-secondary)]">{uploadProgress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-border)]">
                    <div
                      className="h-full rounded-full bg-[var(--color-primary-blue)] transition-all duration-300"
                      style={{ width: `${uploadProgress}%` }}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-1.5 sm:grid-cols-4">
                    {PROCESS_STAGES.map((st, idx) => (
                      <div
                        key={st.key}
                        className={`text-[11px] ${
                          idx <= stageIndex
                            ? 'font-medium text-[var(--color-primary-navy)]'
                            : 'text-[var(--color-text-muted)]'
                        }`}
                      >
                        {idx < stageIndex ? '✓ ' : idx === stageIndex ? '• ' : ''}
                        {st.label}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              <div className="flex flex-wrap items-center justify-end gap-3 pt-2">
                <Button
                  type="button"
                  onClick={handleUploadAll}
                  isLoading={isUploading}
                  disabled={queuedFiles.length === 0}
                >
                  Upload &amp; Run Preliminary Check
                </Button>
              </div>
            </Card>
          )}
        </div>

        {/* Upload Guidelines Sidebar */}
        <div className="lg:col-span-4 space-y-4">
          <Card>
            <CardHeader
              title="Upload Guidelines"
              subtitle="Follow these tips for clearer preliminary checks."
            />
            <ul className="space-y-2.5 text-sm text-[var(--color-text-secondary)]">
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" />
                <span>Upload clear and readable scans.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" />
                <span>Avoid shadows and glare over text or QR codes.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" />
                <span>Ensure all four document corners are visible.</span>
              </li>
              <li className="flex items-start gap-2">
                <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-success)]" />
                <span>Upload all pages of multi-page certificates.</span>
              </li>
              <li className="flex items-start gap-2">
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-warning)]" />
                <span>Do not upload unnecessary sensitive documents.</span>
              </li>
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}

