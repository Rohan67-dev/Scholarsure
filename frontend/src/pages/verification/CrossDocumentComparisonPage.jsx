import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { CheckCircle2, GitCompareArrows, Upload } from 'lucide-react';
import { verificationService } from '../../services/verificationService';
import { useDocumentStore } from '../../store/documentStore';
import { Card, CardHeader } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Select } from '../../components/common/Select';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { PageSkeleton } from '../../components/common/Loader';
import { useToast } from '../../hooks/useToast';

const COMPARISON_FIELDS = [
  { key: 'all', label: 'All Comparison Fields' },
  { key: 'fullName', label: 'Name' },
  { key: 'dateOfBirth', label: 'Date of Birth' },
  { key: 'guardianName', label: 'Parent / Guardian Name' },
  { key: 'address', label: 'Address' },
  { key: 'issueDate', label: 'Certificate Issue Date' },
  { key: 'expiryDate', label: 'Certificate Expiry Date' },
];

const STATUS_BADGE = {
  reference: { label: 'Reference', tone: 'info' },
  match: { label: 'Match', tone: 'success' },
  review: { label: 'Review', tone: 'warning' },
  missing: { label: 'Missing', tone: 'neutral' },
  available: { label: 'Available', tone: 'info' },
  not_available: { label: 'Not Compared', tone: 'neutral' },
};

export function CrossDocumentComparisonPage() {
  const toast = useToast();
  const { documents, fetchDocuments } = useDocumentStore();

  const [selectedIds, setSelectedIds] = useState([]);
  const [selectedField, setSelectedField] = useState('all');
  const [statusView, setStatusView] = useState('all'); // 'all' | 'matched' | 'mismatched'
  const [comparison, setComparison] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const runComparison = async (ids) => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await verificationService.compareDocuments(ids);
      setComparison(res.data);
    } catch (err) {
      setError(err.message || 'Unable to compare documents.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchDocuments()
      .then((docs) => {
        if (!active) return;
        const ids = docs.map((d) => d.id);
        setSelectedIds(ids);
        if (ids.length > 0) {
          return runComparison(ids);
        }
        setIsLoading(false);
        return null;
      })
      .catch((err) => {
        if (active) {
          setError(err.message || 'Unable to load documents for comparison.');
          setIsLoading(false);
        }
      });
    return () => {
      active = false;
    };
  }, [fetchDocuments]);

  const toggleDocSelection = (id) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleMarkReviewed = async (key) => {
    try {
      const res = await verificationService.markComparisonReviewed(key);
      setComparison((prev) => (prev ? { ...prev, reviewedKeys: res.data } : prev));
      toast.success('Discrepancy marked as reviewed.');
    } catch (err) {
      toast.error(err.message || 'Unable to update review status.');
    }
  };

  const visibleFields = useMemo(() => {
    if (selectedField === 'all') {
      return COMPARISON_FIELDS.filter((f) => f.key !== 'all');
    }
    return COMPARISON_FIELDS.filter((f) => f.key === selectedField);
  }, [selectedField]);

  const filteredRows = useMemo(() => {
    const rows = comparison?.rows || [];
    if (statusView === 'all') return rows;
    return rows.filter((row) => {
      const statuses = visibleFields.map((f) => row.fields[f.key]?.status);
      if (statusView === 'matched') {
        return statuses.some((s) => s === 'match' || s === 'reference');
      }
      if (statusView === 'mismatched') {
        return statuses.some((s) => s === 'review');
      }
      return true;
    });
  }, [comparison, statusView, visibleFields]);

  if (isLoading && !comparison) {
    return <PageSkeleton />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to compare documents"
        message={error}
        onRetry={() => runComparison(selectedIds)}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-[var(--color-primary-navy)]">
            Cross-Document Comparison
          </h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Compare extracted student details across your uploaded documents to spot differences
            before applying.
          </p>
        </div>
        <Link to="/documents/upload">
          <Button variant="outline" size="sm" leftIcon={<Upload className="h-4 w-4" />}>
            Upload Document
          </Button>
        </Link>
      </div>

      {documents.length === 0 ? (
        <EmptyState
          icon={GitCompareArrows}
          title="No documents available to compare"
          description="Upload at least two documents (such as Aadhaar, SSC Marksheet, or Income Certificate) to compare extracted fields side by side."
          action={
            <Link to="/documents/upload">
              <Button>Upload Documents</Button>
            </Link>
          }
        />
      ) : (
        <>
          {/* Selection & Filters */}
          <Card className="space-y-4">
            <CardHeader
              title="Select Documents &amp; Fields"
              subtitle={
                comparison?.referenceDocumentName
                  ? `Primary comparison reference: ${comparison.referenceDocumentName}`
                  : 'Choose documents to compare side by side.'
              }
              action={
                <Button
                  size="sm"
                  onClick={() => runComparison(selectedIds)}
                  disabled={selectedIds.length === 0}
                  isLoading={isLoading}
                >
                  Compare Selected ({selectedIds.length})
                </Button>
              }
            />

            <div className="flex flex-wrap gap-2">
              {documents.map((doc) => {
                const checked = selectedIds.includes(doc.id);
                return (
                  <label
                    key={doc.id}
                    className={`inline-flex items-center gap-2 rounded-[var(--radius-md)] border px-3 py-2 text-xs font-medium cursor-pointer transition-colors ${
                      checked
                        ? 'border-[var(--color-primary-blue)] bg-[var(--color-primary-light)] text-[var(--color-primary-navy)]'
                        : 'border-[var(--color-border)] bg-white text-[var(--color-text-secondary)]'
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleDocSelection(doc.id)}
                      className="h-3.5 w-3.5 accent-[var(--color-primary-blue)]"
                    />
                    <span>{doc.name}</span>
                  </label>
                );
              })}
            </div>

            <div className="grid grid-cols-1 gap-3 border-t border-[var(--color-border)] pt-4 sm:grid-cols-2">
              <Select
                label="Filter by Field"
                value={selectedField}
                onChange={(e) => setSelectedField(e.target.value)}
                options={COMPARISON_FIELDS.map((f) => ({ value: f.key, label: f.label }))}
              />

              <Select
                label="Filter by Comparison Status"
                value={statusView}
                onChange={(e) => setStatusView(e.target.value)}
                options={[
                  { value: 'all', label: 'Show All Documents' },
                  { value: 'mismatched', label: 'Show Differences / Needs Review Only' },
                  { value: 'matched', label: 'Show Matched Fields Only' },
                ]}
              />
            </div>
          </Card>

          {/* Desktop Comparison Table */}
          <Card padding="p-0" className="hidden overflow-hidden md:block">
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-[var(--color-border)] bg-[var(--color-bg-main)] text-xs font-semibold text-[var(--color-text-secondary)]">
                  <tr>
                    <th className="px-4 py-3">Document</th>
                    {visibleFields.map((f) => (
                      <th key={f.key} className="px-4 py-3">
                        {f.label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--color-border)]">
                  {filteredRows.map((row) => (
                    <tr key={row.documentId} className="align-top">
                      <td className="px-4 py-3.5">
                        <Link
                          to={`/documents/${row.documentId}/report`}
                          className="font-semibold text-[var(--color-primary-navy)] hover:underline"
                        >
                          {row.categoryLabel}
                        </Link>
                        <p className="text-xs text-[var(--color-text-muted)]">{row.documentName}</p>
                      </td>
                      {visibleFields.map((f) => {
                        const cell = row.fields[f.key] || { value: null, status: 'missing' };
                        const badgeMeta = STATUS_BADGE[cell.status] || STATUS_BADGE.missing;
                        const reviewKey = `${row.documentId}:${f.key}`;
                        const isReviewed = comparison?.reviewedKeys?.includes(reviewKey);

                        return (
                          <td
                            key={f.key}
                            className={`px-4 py-3.5 ${
                              cell.status === 'review' && !isReviewed
                                ? 'bg-[var(--color-warning-light)]/50'
                                : ''
                            }`}
                          >
                            <p className="text-sm font-medium text-[var(--color-text-main)]">
                              {cell.value || 'Not available in this document.'}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-2">
                              <Badge tone={isReviewed ? 'success' : badgeMeta.tone}>
                                {isReviewed ? 'Reviewed' : badgeMeta.label}
                              </Badge>
                              {cell.status === 'review' && !isReviewed && (
                                <button
                                  type="button"
                                  onClick={() => handleMarkReviewed(reviewKey)}
                                  className="text-xs font-medium text-[var(--color-primary-blue)] hover:underline cursor-pointer"
                                >
                                  Mark reviewed
                                </button>
                              )}
                            </div>
                          </td>
                        );
                      })}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </Card>

          {/* Mobile Comparison Cards */}
          <div className="space-y-4 md:hidden">
            {filteredRows.map((row) => (
              <Card key={row.documentId} className="space-y-3">
                <div className="border-b border-[var(--color-border)] pb-2.5">
                  <Link
                    to={`/documents/${row.documentId}/report`}
                    className="text-sm font-semibold text-[var(--color-primary-navy)] hover:underline"
                  >
                    {row.categoryLabel}
                  </Link>
                  <p className="text-xs text-[var(--color-text-muted)]">{row.documentName}</p>
                </div>
                <div className="space-y-2.5">
                  {visibleFields.map((f) => {
                    const cell = row.fields[f.key] || { value: null, status: 'missing' };
                    const badgeMeta = STATUS_BADGE[cell.status] || STATUS_BADGE.missing;
                    const reviewKey = `${row.documentId}:${f.key}`;
                    const isReviewed = comparison?.reviewedKeys?.includes(reviewKey);
                    return (
                      <div
                        key={f.key}
                        className={`rounded-[var(--radius-md)] border border-[var(--color-border)] p-3 ${
                          cell.status === 'review' && !isReviewed
                            ? 'bg-[var(--color-warning-light)]/50'
                            : 'bg-[var(--color-bg-main)]'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                            {f.label}
                          </span>
                          <Badge tone={isReviewed ? 'success' : badgeMeta.tone}>
                            {isReviewed ? 'Reviewed' : badgeMeta.label}
                          </Badge>
                        </div>
                        <p className="mt-1 text-sm font-medium text-[var(--color-text-main)]">
                          {cell.value || 'Not available in this document.'}
                        </p>
                        {cell.status === 'review' && !isReviewed && (
                          <button
                            type="button"
                            onClick={() => handleMarkReviewed(reviewKey)}
                            className="mt-2 inline-flex items-center gap-1 text-xs font-medium text-[var(--color-primary-blue)] hover:underline cursor-pointer"
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Mark issue as reviewed
                          </button>
                        )}
                      </div>
                    );
                  })}
                </div>
              </Card>
            ))}
          </div>
        </>
      )}
    </div>
  );
}

