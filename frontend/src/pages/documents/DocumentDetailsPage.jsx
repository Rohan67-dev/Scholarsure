import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  Download,
  RefreshCw,
  Trash2,
  FileBarChart,
  FileText,
  Upload,
} from 'lucide-react';
import { useDocumentStore } from '../../store/documentStore';
import { documentService } from '../../services/documentService';
import { DOCUMENT_STATUS_META } from '../../utils/constants';
import { formatDate, formatDateTime, getCategoryLabel } from '../../utils/formatting';
import { formatFileSize, isImageFile, validateUploadFile } from '../../utils/fileUtils';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { PageSkeleton } from '../../components/common/Loader';
import { ErrorState } from '../../components/common/ErrorState';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../hooks/useToast';

export function DocumentDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const toast = useToast();
  const {
    selectedDocument: doc,
    isLoading,
    error,
    fetchDocumentById,
    deleteDocument,
    replaceDocument,
    recheckDocument,
  } = useDocumentStore();

  const replaceInputRef = useRef(null);
  const [deleteOpen, setDeleteOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRechecking, setIsRechecking] = useState(false);

  useEffect(() => {
    fetchDocumentById(id).catch(() => {});
  }, [id, fetchDocumentById]);

  const handleDownload = async () => {
    try {
      const res = await documentService.downloadDocument(id);
      if (res.data?.url) {
        const anchor = document.createElement('a');
        anchor.href = res.data.url;
        anchor.download = res.data.fileName;
        anchor.click();
      } else {
        toast.info('Sample mock document metadata previewed. Upload a local file to test file download.');
      }
    } catch (err) {
      toast.error(err.message || 'Unable to download file.');
    }
  };

  const handleReplace = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const check = validateUploadFile(file);
    if (!check.valid) {
      toast.error(check.error);
      return;
    }
    try {
      await replaceDocument(id, { file });
      toast.success('Document replaced and preliminary checks updated.');
    } catch (err) {
      toast.error(err.message || 'Unable to replace document.');
    }
  };

  const handleRecheck = async () => {
    setIsRechecking(true);
    try {
      await recheckDocument(id);
      toast.success('Preliminary recheck completed.');
    } catch (err) {
      toast.error(err.message || 'Recheck failed.');
    } finally {
      setIsRechecking(false);
    }
  };

  const handleDelete = async () => {
    setIsDeleting(true);
    try {
      await deleteDocument(id);
      toast.success('Document deleted.');
      navigate('/documents', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Unable to delete document.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading && !doc) {
    return <PageSkeleton />;
  }

  if (error || !doc) {
    return (
      <ErrorState
        title="Document not found"
        message={error || 'This document may have been deleted.'}
        onRetry={() => fetchDocumentById(id)}
      />
    );
  }

  const statusMeta = DOCUMENT_STATUS_META[doc.status] || DOCUMENT_STATUS_META.uploaded;
  const extracted = doc.extractedData || {};

  return (
    <div className="space-y-6">
      <input
        ref={replaceInputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        className="sr-only"
        onChange={handleReplace}
      />

      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'My Documents', to: '/documents' },
          { label: doc.name },
        ]}
      />

      {/* Header */}
      <div className="flex flex-col justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white p-5 sm:flex-row sm:items-center">
        <div className="space-y-1.5 min-w-0">
          <div className="flex flex-wrap items-center gap-2.5">
            <h2 className="truncate text-xl font-bold text-[var(--color-primary-navy)]">
              {getCategoryLabel(doc.category)}
            </h2>
            <Badge tone={statusMeta.tone}>{statusMeta.label}</Badge>
          </div>
          <p className="truncate text-sm text-[var(--color-text-secondary)]">
            {doc.name} · Uploaded on {formatDate(doc.uploadedAt)}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <Link to={`/documents/${doc.id}/report`}>
            <Button size="sm" leftIcon={<FileBarChart className="h-4 w-4" />}>
              View Verification Report
            </Button>
          </Link>
          <Button
            size="sm"
            variant="outline"
            onClick={handleDownload}
            leftIcon={<Download className="h-4 w-4" />}
          >
            Download
          </Button>
          <Button
            size="sm"
            variant="outline"
            onClick={() => replaceInputRef.current?.click()}
            leftIcon={<Upload className="h-4 w-4" />}
          >
            Replace
          </Button>
          <Button
            size="sm"
            variant="outline"
            isLoading={isRechecking}
            onClick={handleRecheck}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Recheck
          </Button>
          <Button
            size="sm"
            variant="destructive"
            onClick={() => setDeleteOpen(true)}
            leftIcon={<Trash2 className="h-4 w-4" />}
          >
            Delete
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Preview Pane */}
        <Card className="lg:col-span-7">
          <CardHeader title="Document Preview" subtitle="Local file preview when available." />
          {doc.previewUrl ? (
            isImageFile(doc.mimeType, doc.name) ? (
              <div className="overflow-hidden rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)]">
                <img
                  src={doc.previewUrl}
                  alt={`Preview of ${doc.name}`}
                  className="max-h-[480px] w-full object-contain"
                />
              </div>
            ) : (
              <iframe
                title={`Preview of ${doc.name}`}
                src={doc.previewUrl}
                className="h-[460px] w-full rounded-[var(--radius-md)] border border-[var(--color-border)]"
              />
            )
          ) : (
            <div className="flex flex-col items-center justify-center rounded-[var(--radius-md)] border border-dashed border-[var(--color-border-strong)] bg-[var(--color-bg-main)] px-6 py-16 text-center">
              <FileText className="mb-3 h-10 w-10 text-[var(--color-primary-blue)]" />
              <p className="text-sm font-semibold text-[var(--color-text-main)]">
                Sample Demo Document Preview Unavailable
              </p>
              <p className="mt-1 max-w-md text-xs text-[var(--color-text-secondary)]">
                This is a seeded demo document record. Use &ldquo;Replace&rdquo; above to select a
                local PDF or image file from your device for live preview.
              </p>
            </div>
          )}
        </Card>

        {/* Metadata & Extracted Fields */}
        <div className="space-y-5 lg:col-span-5">
          <Card>
            <CardHeader title="File Information" />
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--color-text-secondary)]">File Name</dt>
                <dd className="truncate font-medium text-[var(--color-text-main)]">{doc.name}</dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--color-text-secondary)]">Category</dt>
                <dd className="font-medium text-[var(--color-text-main)]">
                  {getCategoryLabel(doc.category)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--color-text-secondary)]">File Size</dt>
                <dd className="font-medium text-[var(--color-text-main)]">
                  {formatFileSize(doc.fileSize)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--color-text-secondary)]">Uploaded</dt>
                <dd className="font-medium text-[var(--color-text-main)]">
                  {formatDateTime(doc.uploadedAt)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--color-text-secondary)]">Last Checked</dt>
                <dd className="font-medium text-[var(--color-text-main)]">
                  {formatDateTime(doc.lastCheckedAt)}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--color-text-secondary)]">Expiry Date</dt>
                <dd className="font-medium text-[var(--color-text-main)]">
                  {doc.expiryDate ? formatDate(doc.expiryDate) : 'Not applicable'}
                </dd>
              </div>
            </dl>
          </Card>

          <Card>
            <CardHeader
              title="Extracted Information"
              subtitle="Extracted information — please verify manually."
            />
            <dl className="space-y-2.5 text-sm">
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--color-text-secondary)]">Name</dt>
                <dd className="font-medium text-[var(--color-text-main)]">
                  {extracted.fullName || 'Not available'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--color-text-secondary)]">Reference No. (Masked)</dt>
                <dd className="font-medium text-[var(--color-text-main)]">
                  {extracted.documentNumberMasked || 'Not available'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--color-text-secondary)]">Issue Date</dt>
                <dd className="font-medium text-[var(--color-text-main)]">
                  {extracted.issueDate || 'Not available'}
                </dd>
              </div>
              <div className="flex justify-between gap-2">
                <dt className="text-[var(--color-text-secondary)]">Expiry Date</dt>
                <dd className="font-medium text-[var(--color-text-main)]">
                  {extracted.expiryDate || 'Not applicable'}
                </dd>
              </div>
            </dl>
          </Card>
        </div>
      </div>

      <ConfirmDialog
        isOpen={deleteOpen}
        onClose={() => setDeleteOpen(false)}
        onConfirm={handleDelete}
        title="Delete document?"
        description={`Deleting "${doc.name}" removes it permanently from your library and updates linked checklists to missing.`}
        confirmLabel="Delete Document"
        isLoading={isDeleting}
      />
    </div>
  );
}

