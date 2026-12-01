import { useEffect, useRef, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  MinusCircle,
  RefreshCw,
  Upload,
  Eye,
  CheckSquare,
} from 'lucide-react';
import { verificationService } from '../../services/verificationService';
import { useDocumentStore } from '../../store/documentStore';
import { formatDateTime, getCategoryLabel } from '../../utils/formatting';
import { validateUploadFile } from '../../utils/fileUtils';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { PageSkeleton } from '../../components/common/Loader';
import { ErrorState } from '../../components/common/ErrorState';
import { useToast } from '../../hooks/useToast';

const CHECK_STATUS_META = {
  passed: { label: 'Passed', tone: 'success', Icon: CheckCircle2 },
  warning: { label: 'Warning', tone: 'warning', Icon: AlertTriangle },
  failed: { label: 'Failed', tone: 'error', Icon: XCircle },
  not_checked: { label: 'Not Checked', tone: 'neutral', Icon: MinusCircle },
};

const SEVERITY_TONE = {
  High: 'error',
  Medium: 'warning',
  Low: 'info',
  Informational: 'neutral',
};

export function VerificationReportPage() {
  const { id } = useParams();
  const toast = useToast();
  const replaceDocument = useDocumentStore((s) => s.replaceDocument);
  const recheckDocument = useDocumentStore((s) => s.recheckDocument);
  const replaceInputRef = useRef(null);

  const [reportData, setReportData] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [isRechecking, setIsRechecking] = useState(false);

  const loadReport = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const res = await verificationService.getVerificationReport(id);
      setReportData(res.data);
    } catch (err) {
      setError(err.message || 'Unable to load verification report.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadReport();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);

  const handleRecheck = async () => {
    setIsRechecking(true);
    try {
      await recheckDocument(id);
      await loadReport();
      toast.success('Preliminary verification re-run completed.');
    } catch (err) {
      toast.error(err.message || 'Unable to recheck document.');
    } finally {
      setIsRechecking(false);
    }
  };

  const handleUploadCorrected = async (e) => {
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
      await loadReport();
      toast.success('Corrected document uploaded and rechecked.');
    } catch (err) {
      toast.error(err.message || 'Unable to upload corrected document.');
    }
  };

  if (isLoading) {
    return <PageSkeleton />;
  }

  if (error || !reportData) {
    return (
      <ErrorState
        title="Unable to load verification report"
        message={error || 'Report could not be found.'}
        onRetry={loadReport}
      />
    );
  }

  const { document: doc, report, extractedData } = reportData;
  const overallTone =
    report?.overallStatus === 'Preliminary Checks Passed'
      ? 'success'
      : report?.overallStatus === 'Needs Attention'
      ? 'warning'
      : report?.overallStatus === 'Unable to Check'
      ? 'error'
      : 'info';

  return (
    <div className="space-y-6">
      <input
        ref={replaceInputRef}
        type="file"
        accept=".pdf,.jpg,.jpeg,.png"
        className="sr-only"
        onChange={handleUploadCorrected}
      />

      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'My Documents', to: '/documents' },
          { label: doc.name, to: `/documents/${doc.id}` },
          { label: 'Verification Report' },
        ]}
      />

      {/* Report Header */}
      <Card className="space-y-4">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--color-primary-navy)]">
                Preliminary Verification Report
              </h2>
              <Badge tone={overallTone}>{report?.overallStatus || 'Processing'}</Badge>
            </div>
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
              {getCategoryLabel(doc.category)} · {doc.name} · Checked on{' '}
              {formatDateTime(doc.lastCheckedAt)}
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            <Button
              size="sm"
              onClick={() => replaceInputRef.current?.click()}
              leftIcon={<Upload className="h-4 w-4" />}
            >
              Upload Corrected Document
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
          </div>
        </div>

        <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-4">
          <p className="text-sm font-medium text-[var(--color-text-main)]">
            {report?.summary}
          </p>
          <p className="mt-1 text-xs text-[var(--color-text-secondary)]">
            This is a preliminary assistance report only — not official government verification or
            authenticity certification.
          </p>
        </div>
      </Card>

      {/* Checks Performed + Extracted Information */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        <Card className="lg:col-span-7">
          <CardHeader
            title="Checks Performed"
            subtitle="Automated preliminary checks across readability and document fields."
          />
          <div className="divide-y divide-[var(--color-border)]">
            {(report?.checks || []).map((check) => {
              const meta = CHECK_STATUS_META[check.status] || CHECK_STATUS_META.not_checked;
              return (
                <div
                  key={check.id}
                  className="flex flex-col justify-between gap-2 py-3 first:pt-0 last:pb-0 sm:flex-row sm:items-center"
                >
                  <div>
                    <p className="text-sm font-medium text-[var(--color-text-main)]">
                      {check.label}
                    </p>
                    <p className="text-xs text-[var(--color-text-secondary)]">{check.note}</p>
                  </div>
                  <div className="shrink-0">
                    <Badge tone={meta.tone} icon={meta.Icon}>
                      {meta.label}
                    </Badge>
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        <Card className="lg:col-span-5">
          <CardHeader
            title="Extracted Information"
            subtitle="Extracted information — please verify manually."
          />
          <dl className="space-y-3 text-sm">
            {[
              { label: 'Name', value: extractedData?.fullName },
              { label: 'Date of Birth', value: extractedData?.dateOfBirth },
              { label: 'Parent / Guardian', value: extractedData?.guardianName },
              { label: 'Certificate / Ref No.', value: extractedData?.documentNumberMasked },
              { label: 'Issue Date', value: extractedData?.issueDate },
              { label: 'Expiry Date', value: extractedData?.expiryDate || 'Not applicable' },
            ].map((row) => (
              <div
                key={row.label}
                className="flex items-start justify-between gap-3 border-b border-[var(--color-border)] pb-2.5 last:border-b-0 last:pb-0"
              >
                <dt className="text-[var(--color-text-secondary)]">{row.label}</dt>
                <dd className="text-right font-medium text-[var(--color-text-main)]">
                  {row.value || 'Not available'}
                </dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>

      {/* Issues Section */}
      <Card>
        <CardHeader
          title="Issues &amp; Recommendations"
          subtitle="Review flagged items carefully against your original documents."
        />
        {(report?.issues || []).length === 0 ? (
          <div className="flex items-center gap-3 rounded-[var(--radius-md)] border border-[#b9e2c9] bg-[var(--color-success-light)]/60 p-4">
            <CheckCircle2 className="h-5 w-5 shrink-0 text-[var(--color-success)]" />
            <p className="text-sm text-[var(--color-text-main)]">
              No preliminary issues were detected in this document. Still verify all fields against
              your physical original before submitting on the official portal.
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {report.issues.map((issue) => (
              <div
                key={issue.id}
                className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-4 space-y-2.5"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone={SEVERITY_TONE[issue.severity] || 'neutral'}>
                      {issue.severity}
                    </Badge>
                    <h3 className="text-sm font-semibold text-[var(--color-text-main)]">
                      {issue.title}
                    </h3>
                  </div>
                  <span className="text-xs font-medium text-[var(--color-text-secondary)]">
                    Field: {issue.field}
                  </span>
                </div>
                <p className="text-sm text-[var(--color-text-secondary)]">{issue.explanation}</p>
                <div className="rounded-[var(--radius-sm)] border border-[var(--color-border)] bg-white p-3 text-xs">
                  <span className="font-semibold text-[var(--color-primary-navy)]">
                    Suggested Action:{' '}
                  </span>
                  <span className="text-[var(--color-text-main)]">{issue.suggestedAction}</span>
                </div>
              </div>
            ))}
          </div>
        )}
      </Card>

      {/* Footer Actions */}
      <div className="flex flex-wrap items-center gap-3">
        <Link to={`/documents/${doc.id}`}>
          <Button variant="outline" leftIcon={<Eye className="h-4 w-4" />}>
            View Document
          </Button>
        </Link>
        <Link to="/verification">
          <Button variant="outline">Open Cross-Document Comparison</Button>
        </Link>
        <Link to="/checklist">
          <Button variant="secondary" leftIcon={<CheckSquare className="h-4 w-4" />}>
            Return to Checklist
          </Button>
        </Link>
      </div>
    </div>
  );
}

