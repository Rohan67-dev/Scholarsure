import { useEffect } from 'react';
import { Link, useParams } from 'react-router-dom';
import { Upload, CheckSquare, Clock, AlertTriangle } from 'lucide-react';
import { useApplicationStore } from '../../store/applicationStore';
import { useDocumentStore } from '../../store/documentStore';
import { APPLICATION_STATUS_META, DOCUMENT_STATUS_META } from '../../utils/constants';
import { formatDate, formatRelativeTime } from '../../utils/formatting';
import { Breadcrumbs } from '../../components/common/Breadcrumbs';
import { Card, CardHeader } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { PageSkeleton } from '../../components/common/Loader';
import { ErrorState } from '../../components/common/ErrorState';

export function ApplicationDetailsPage() {
  const { id } = useParams();
  const {
    currentApplication: app,
    isLoading,
    error,
    fetchApplicationById,
  } = useApplicationStore();
  const { documents, fetchDocuments } = useDocumentStore();

  useEffect(() => {
    fetchApplicationById(id).catch(() => {});
    fetchDocuments().catch(() => {});
  }, [id, fetchApplicationById, fetchDocuments]);

  if (isLoading && !app) {
    return <PageSkeleton />;
  }

  if (error || !app) {
    return (
      <ErrorState
        title="Application not found"
        message={error || 'This application checklist could not be loaded.'}
        onRetry={() => fetchApplicationById(id)}
      />
    );
  }

  const meta = APPLICATION_STATUS_META[app.status] || APPLICATION_STATUS_META.in_progress;
  const checklist = app.checklist || [];
  const applicable = checklist.filter((i) => i.status !== 'not_applicable');
  const uploadedCount = applicable.filter((i) => i.status !== 'missing').length;
  const progressPct =
    applicable.length > 0 ? Math.round((uploadedCount / applicable.length) * 100) : 0;

  const linkedDocs = documents.filter((d) =>
    checklist.some((item) => item.documentId === d.id)
  );
  const flaggedItems = checklist.filter(
    (i) => i.status === 'needs_attention' || i.status === 'missing'
  );

  return (
    <div className="space-y-6">
      <Breadcrumbs
        items={[
          { label: 'Dashboard', to: '/dashboard' },
          { label: 'My Applications', to: '/applications' },
          { label: app.name },
        ]}
      />

      {/* Summary Header */}
      <Card className="space-y-4">
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h2 className="text-xl sm:text-2xl font-bold text-[var(--color-primary-navy)]">
                {app.name}
              </h2>
              <Badge tone={meta.tone}>{meta.label}</Badge>
            </div>
            <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
              {app.schemeType} · Academic Year {app.academicYear} · Created {formatDate(app.createdAt)}
            </p>
            {app.notes && (
              <p className="mt-2 text-xs text-[var(--color-text-secondary)]">{app.notes}</p>
            )}
          </div>

          <div className="flex flex-wrap gap-2">
            <Link to={`/checklist?appId=${app.id}`}>
              <Button size="sm" leftIcon={<CheckSquare className="h-4 w-4" />}>
                Open Checklist
              </Button>
            </Link>
            <Link to="/documents/upload">
              <Button size="sm" variant="outline" leftIcon={<Upload className="h-4 w-4" />}>
                Upload Document
              </Button>
            </Link>
          </div>
        </div>

        <div>
          <div className="mb-1.5 flex items-center justify-between text-xs font-medium">
            <span className="text-[var(--color-text-secondary)]">
              Checklist Readiness ({uploadedCount} of {applicable.length} uploaded)
            </span>
            <span className="text-[var(--color-text-main)]">{progressPct}%</span>
          </div>
          <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-bg-muted)]">
            <div
              className="h-full rounded-full bg-[var(--color-primary-blue)]"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-[var(--color-text-muted)]">
            MahaSahayak prepares and checks your documents only. Applications must be submitted on
            the official scholarship portal.
          </p>
        </div>
      </Card>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* Checklist & Linked Documents */}
        <div className="space-y-6 lg:col-span-7">
          <Card>
            <CardHeader
              title="Checklist Summary"
              action={
                <Link
                  to={`/checklist?appId=${app.id}`}
                  className="text-xs font-medium text-[var(--color-primary-blue)] hover:underline"
                >
                  Edit checklist
                </Link>
              }
            />
            <div className="divide-y divide-[var(--color-border)]">
              {checklist.map((item) => (
                <div
                  key={item.id}
                  className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                >
                  <div>
                    <p className="text-sm font-medium text-[var(--color-text-main)]">{item.name}</p>
                    {item.issueNote && (
                      <p className="text-xs text-[var(--color-text-secondary)]">{item.issueNote}</p>
                    )}
                  </div>
                  <Badge
                    tone={
                      item.status === 'complete'
                        ? 'success'
                        : item.status === 'needs_attention'
                        ? 'warning'
                        : item.status === 'missing'
                        ? 'error'
                        : item.status === 'uploaded'
                        ? 'info'
                        : 'neutral'
                    }
                  >
                    {item.status.replace('_', ' ')}
                  </Badge>
                </div>
              ))}
            </div>
          </Card>

          <Card>
            <CardHeader title="Linked Documents" />
            {linkedDocs.length === 0 ? (
              <p className="text-sm text-[var(--color-text-secondary)]">
                No documents linked to this application yet.
              </p>
            ) : (
              <div className="divide-y divide-[var(--color-border)]">
                {linkedDocs.map((doc) => {
                  const docMeta = DOCUMENT_STATUS_META[doc.status] || DOCUMENT_STATUS_META.uploaded;
                  return (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-3 first:pt-0 last:pb-0"
                    >
                      <Link
                        to={`/documents/${doc.id}`}
                        className="text-sm font-medium text-[var(--color-primary-navy)] hover:underline"
                      >
                        {doc.name}
                      </Link>
                      <div className="flex items-center gap-2">
                        <Badge tone={docMeta.tone}>{docMeta.label}</Badge>
                        <Link
                          to={`/documents/${doc.id}/report`}
                          className="text-xs font-medium text-[var(--color-primary-blue)] hover:underline"
                        >
                          Report
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </Card>
        </div>

        {/* Issues & Activity */}
        <div className="space-y-6 lg:col-span-5">
          <Card>
            <CardHeader title="Items Requiring Attention" />
            {flaggedItems.length === 0 ? (
              <p className="text-sm text-[var(--color-success)] font-medium">
                No missing documents or flagged issues remain in this checklist.
              </p>
            ) : (
              <ul className="space-y-3">
                {flaggedItems.map((item) => (
                  <li
                    key={item.id}
                    className="flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-3"
                  >
                    <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-warning)]" />
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[var(--color-text-main)]">
                        {item.name}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        {item.issueNote || 'Action required.'}
                      </p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Card>

          <Card>
            <CardHeader title="Activity History" />
            {(app.activity || []).length === 0 ? (
              <p className="text-sm text-[var(--color-text-secondary)]">No recorded activity.</p>
            ) : (
              <ol className="space-y-3.5">
                {app.activity.map((act) => (
                  <li key={act.id} className="flex items-start gap-2.5">
                    <Clock className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary-blue)]" />
                    <div>
                      <p className="text-sm font-medium text-[var(--color-text-main)]">
                        {act.title}
                      </p>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        {act.description}
                      </p>
                      <p className="mt-0.5 text-[11px] text-[var(--color-text-muted)]">
                        {formatRelativeTime(act.timestamp)}
                      </p>
                    </div>
                  </li>
                ))}
              </ol>
            )}
          </Card>
        </div>
      </div>
    </div>
  );
}

