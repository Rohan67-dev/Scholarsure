import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Upload,
  Search,
  LayoutGrid,
  List,
  FileText,
  Eye,
  FileBarChart,
  RefreshCw,
  Trash2,
  FolderOpen,
} from 'lucide-react';
import { useDocumentStore } from '../../store/documentStore';
import {
  DOCUMENT_CATEGORIES,
  DOCUMENT_STATUS_META,
} from '../../utils/constants';
import { formatDate, getCategoryLabel } from '../../utils/formatting';
import { formatFileSize, validateUploadFile } from '../../utils/fileUtils';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';
import { Select } from '../../components/common/Select';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { PageSkeleton } from '../../components/common/Loader';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../hooks/useToast';

const STATUS_TABS = [
  { value: 'all', label: 'All' },
  { value: 'passed', label: 'Checked' },
  { value: 'needs_attention', label: 'Needs Attention' },
  { value: 'uploaded', label: 'Uploaded' },
  { value: 'processing', label: 'Processing' },
  { value: 'pending', label: 'Pending' },
];

export function MyDocumentsPage() {
  const toast = useToast();
  const {
    documents,
    isLoading,
    error,
    fetchDocuments,
    deleteDocument,
    replaceDocument,
    recheckDocument,
  } = useDocumentStore();

  const [viewMode, setViewMode] = useState('grid');
  const [statusFilter, setStatusFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [recheckingId, setRecheckingId] = useState(null);
  const replaceInputRef = useRef(null);
  const [replaceTargetId, setReplaceTargetId] = useState(null);

  useEffect(() => {
    fetchDocuments().catch(() => {});
  }, [fetchDocuments]);

  const filteredDocuments = useMemo(() => {
    return documents.filter((doc) => {
      if (statusFilter !== 'all' && doc.status !== statusFilter) return false;
      if (categoryFilter !== 'all' && doc.category !== categoryFilter) return false;

      if (dateFilter !== 'all') {
        const uploadedTime = new Date(doc.uploadedAt).getTime();
        const daysAgo = (Date.now() - uploadedTime) / (1000 * 60 * 60 * 24);
        if (dateFilter === '7d' && daysAgo > 7) return false;
        if (dateFilter === '30d' && daysAgo > 30) return false;
      }

      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        const matchName = doc.name.toLowerCase().includes(q);
        const matchCat = getCategoryLabel(doc.category).toLowerCase().includes(q);
        if (!matchName && !matchCat) return false;
      }

      return true;
    });
  }, [documents, statusFilter, categoryFilter, dateFilter, searchQuery]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteDocument(deleteTarget.id);
      toast.success('Document deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message || 'Unable to delete document.');
    } finally {
      setIsDeleting(false);
    }
  };

  const handleRecheck = async (id) => {
    setRecheckingId(id);
    try {
      await recheckDocument(id);
      toast.success('Preliminary recheck completed.');
    } catch (err) {
      toast.error(err.message || 'Recheck failed.');
    } finally {
      setRecheckingId(null);
    }
  };

  const triggerReplace = (id) => {
    setReplaceTargetId(id);
    replaceInputRef.current?.click();
  };

  const handleReplaceFileSelected = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !replaceTargetId) return;

    const check = validateUploadFile(file);
    if (!check.valid) {
      toast.error(check.error);
      return;
    }

    try {
      await replaceDocument(replaceTargetId, { file });
      toast.success('Document replaced and preliminary checks updated.');
    } catch (err) {
      toast.error(err.message || 'Unable to replace document.');
    } finally {
      setReplaceTargetId(null);
    }
  };

  if (isLoading && documents.length === 0) {
    return <PageSkeleton />;
  }

  if (error) {
    return <ErrorState title="Unable to load documents" message={error} onRetry={() => fetchDocuments()} />;
  }

  return (
    <div className="space-y-6">
      <input
        ref={replaceInputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        className="sr-only"
        onChange={handleReplaceFileSelected}
      />

      {/* Page Header */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-[var(--color-primary-navy)]">My Documents</h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Manage the documents you have uploaded and review their checking status.
          </p>
        </div>
        <Link to="/documents/upload">
          <Button leftIcon={<Upload className="h-4 w-4" />}>Upload Document</Button>
        </Link>
      </div>

      {/* Filters & Search */}
      <Card padding="p-4" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter by status">
            {STATUS_TABS.map((tab) => (
              <button
                key={tab.value}
                type="button"
                role="tab"
                aria-selected={statusFilter === tab.value}
                onClick={() => setStatusFilter(tab.value)}
                className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
                  statusFilter === tab.value
                    ? 'bg-[var(--color-primary-navy)] text-white'
                    : 'bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)]'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          <div className="flex items-center gap-1 rounded-[var(--radius-md)] border border-[var(--color-border)] p-1">
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              aria-label="Grid view"
              aria-pressed={viewMode === 'grid'}
              className={`rounded p-1.5 cursor-pointer ${
                viewMode === 'grid'
                  ? 'bg-[var(--color-primary-light)] text-[var(--color-primary-navy)]'
                  : 'text-[var(--color-text-secondary)]'
              }`}
            >
              <LayoutGrid className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setViewMode('list')}
              aria-label="List view"
              aria-pressed={viewMode === 'list'}
              className={`rounded p-1.5 cursor-pointer ${
                viewMode === 'list'
                  ? 'bg-[var(--color-primary-light)] text-[var(--color-primary-navy)]'
                  : 'text-[var(--color-text-secondary)]'
              }`}
            >
              <List className="h-4 w-4" />
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--color-text-muted)]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by file name or category..."
              aria-label="Search documents"
              className="w-full rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white py-2 pl-9 pr-3 text-sm text-[var(--color-text-main)] placeholder:text-[var(--color-text-muted)] focus:border-[var(--color-primary-blue)] focus:outline-none"
            />
          </div>

          <Select
            aria-label="Filter by document category"
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            options={[{ value: 'all', label: 'All Document Types' }, ...DOCUMENT_CATEGORIES]}
          />

          <Select
            aria-label="Filter by upload date"
            value={dateFilter}
            onChange={(e) => setDateFilter(e.target.value)}
            options={[
              { value: 'all', label: 'Any Upload Date' },
              { value: '7d', label: 'Last 7 Days' },
              { value: '30d', label: 'Last 30 Days' },
            ]}
          />
        </div>
      </Card>

      {/* Empty State */}
      {documents.length === 0 ? (
        <EmptyState
          icon={FolderOpen}
          title="No documents uploaded yet"
          description="Upload your scholarship and academic documents to organize them and run preliminary readability checks."
          action={
            <Link to="/documents/upload">
              <Button leftIcon={<Upload className="h-4 w-4" />}>Upload First Document</Button>
            </Link>
          }
        />
      ) : filteredDocuments.length === 0 ? (
        <EmptyState
          icon={Search}
          title="No documents match your filters"
          description="Try clearing the search term or switching back to all document types."
          action={
            <Button
              variant="outline"
              onClick={() => {
                setStatusFilter('all');
                setCategoryFilter('all');
                setDateFilter('all');
                setSearchQuery('');
              }}
            >
              Reset Filters
            </Button>
          }
        />
      ) : viewMode === 'grid' ? (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredDocuments.map((doc) => {
            const meta = DOCUMENT_STATUS_META[doc.status] || DOCUMENT_STATUS_META.uploaded;
            return (
              <Card key={doc.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-light)] text-[var(--color-primary-blue)]">
                        <FileText className="h-5 w-5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-[var(--color-text-main)]">
                          {getCategoryLabel(doc.category)}
                        </p>
                        <p className="truncate text-xs text-[var(--color-text-secondary)]">
                          {doc.name}
                        </p>
                      </div>
                    </div>
                  </div>

                  <Badge tone={meta.tone}>{meta.label}</Badge>

                  <dl className="grid grid-cols-2 gap-2 rounded-[var(--radius-md)] bg-[var(--color-bg-main)] p-3 text-xs">
                    <div>
                      <dt className="text-[var(--color-text-muted)]">Uploaded</dt>
                      <dd className="font-medium text-[var(--color-text-main)]">
                        {formatDate(doc.uploadedAt)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-[var(--color-text-muted)]">Last Checked</dt>
                      <dd className="font-medium text-[var(--color-text-main)]">
                        {formatDate(doc.lastCheckedAt)}
                      </dd>
                    </div>
                    {doc.expiryDate && (
                      <div className="col-span-2">
                        <dt className="text-[var(--color-text-muted)]">Valid Until</dt>
                        <dd className="font-medium text-[var(--color-warning)]">
                          {formatDate(doc.expiryDate)}
                        </dd>
                      </div>
                    )}
                  </dl>
                </div>

                <div className="flex flex-wrap items-center gap-1.5 border-t border-[var(--color-border)] pt-3">
                  <Link to={`/documents/${doc.id}`}>
                    <Button size="sm" variant="outline" leftIcon={<Eye className="h-3.5 w-3.5" />}>
                      View
                    </Button>
                  </Link>
                  <Link to={`/documents/${doc.id}/report`}>
                    <Button size="sm" variant="secondary" leftIcon={<FileBarChart className="h-3.5 w-3.5" />}>
                      Report
                    </Button>
                  </Link>
                  <Button
                    size="sm"
                    variant="text"
                    onClick={() => triggerReplace(doc.id)}
                  >
                    Replace
                  </Button>
                  <Button
                    size="sm"
                    variant="text"
                    isLoading={recheckingId === doc.id}
                    onClick={() => handleRecheck(doc.id)}
                  >
                    Recheck
                  </Button>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(doc)}
                    aria-label={`Delete ${doc.name}`}
                    className="ml-auto rounded p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-error-light)] hover:text-[var(--color-error)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      ) : (
        <Card padding="p-0" className="overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-sm">
              <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg-main)] text-xs font-semibold text-[var(--color-text-secondary)]">
                <tr>
                  <th className="px-4 py-3">Document</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Uploaded</th>
                  <th className="px-4 py-3">Status</th>
                  <th className="px-4 py-3 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[var(--color-border)]">
                {filteredDocuments.map((doc) => {
                  const meta = DOCUMENT_STATUS_META[doc.status] || DOCUMENT_STATUS_META.uploaded;
                  return (
                    <tr key={doc.id} className="hover:bg-[var(--color-bg-main)]/50">
                      <td className="px-4 py-3">
                        <Link
                          to={`/documents/${doc.id}`}
                          className="font-medium text-[var(--color-text-main)] hover:text-[var(--color-primary-blue)]"
                        >
                          {doc.name}
                        </Link>
                        <p className="text-xs text-[var(--color-text-muted)]">
                          {formatFileSize(doc.fileSize)}
                          {doc.expiryDate ? ` · Expires ${formatDate(doc.expiryDate)}` : ''}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-[var(--color-text-secondary)]">
                        {getCategoryLabel(doc.category)}
                      </td>
                      <td className="px-4 py-3 text-xs text-[var(--color-text-secondary)]">
                        {formatDate(doc.uploadedAt)}
                      </td>
                      <td className="px-4 py-3">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
                      </td>
                      <td className="px-4 py-3 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <Link to={`/documents/${doc.id}/report`}>
                            <Button size="sm" variant="secondary">
                              Report
                            </Button>
                          </Link>
                          <Button
                            size="sm"
                            variant="outline"
                            onClick={() => triggerReplace(doc.id)}
                          >
                            Replace
                          </Button>
                          <Button
                            size="sm"
                            variant="text"
                            isLoading={recheckingId === doc.id}
                            onClick={() => handleRecheck(doc.id)}
                            leftIcon={<RefreshCw className="h-3.5 w-3.5" />}
                          >
                            Recheck
                          </Button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(doc)}
                            aria-label={`Delete ${doc.name}`}
                            className="rounded p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-error-light)] hover:text-[var(--color-error)] cursor-pointer"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete document?"
        description={`Deleting "${deleteTarget?.name || ''}" removes the file and its preliminary verification report from your library, and marks any linked checklist requirement as missing.`}
        confirmLabel="Delete Document"
        isLoading={isDeleting}
      />
    </div>
  );
}

