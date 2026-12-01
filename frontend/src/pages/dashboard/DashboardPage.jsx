import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Upload,
  CheckSquare,
  GitCompareArrows,
  FolderKanban,
  FileText,
  CheckCircle2,
  AlertTriangle,
  FileX2,
  ArrowRight,
  Clock,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useDocumentStore } from '../../store/documentStore';
import { useApplicationStore } from '../../store/applicationStore';
import {
  APPLICATION_STATUS_META,
  DOCUMENT_STATUS_META,
} from '../../utils/constants';
import { formatRelativeTime, getCategoryLabel } from '../../utils/formatting';
import { Card, CardHeader } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { PageSkeleton } from '../../components/common/Loader';

export function DashboardPage() {
  const user = useAuthStore((s) => s.user);
  const {
    documents,
    isLoading: docsLoading,
    error: docsError,
    fetchDocuments,
  } = useDocumentStore();
  const {
    applications,
    isLoading: appsLoading,
    error: appsError,
    fetchApplications,
  } = useApplicationStore();

  const loadData = () => {
    fetchDocuments().catch(() => {});
    fetchApplications().catch(() => {});
  };

  useEffect(() => {
    loadData();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const isLoading = (docsLoading || appsLoading) && documents.length === 0 && applications.length === 0;
  const error = docsError || appsError;

  if (isLoading) {
    return <PageSkeleton />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load dashboard"
        message={error}
        onRetry={loadData}
      />
    );
  }

  const activeApp = applications[0] || null;
  const checklist = activeApp?.checklist || [];
  const applicableItems = checklist.filter((i) => i.status !== 'not_applicable');
  const requiredCount = applicableItems.length;
  const uploadedCount = applicableItems.filter(
    (i) => i.status !== 'missing'
  ).length;
  const checkedPassedCount = applicableItems.filter(
    (i) => i.status === 'complete'
  ).length;
  const pendingCheckCount = applicableItems.filter(
    (i) => i.status === 'uploaded'
  ).length;
  const issueCount = applicableItems.filter(
    (i) => i.status === 'needs_attention'
  ).length;
  const missingCount = applicableItems.filter(
    (i) => i.status === 'missing'
  ).length;

  // Deterministic readiness percentage derived from checklist item states
  const readinessScore =
    requiredCount > 0
      ? Math.round(
          ((checkedPassedCount * 1 + pendingCheckCount * 0.7 + issueCount * 0.4) /
            requiredCount) *
            100
        )
      : 0;

  const totalDocs = documents.length;
  const checkedDocsCount = documents.filter((d) => d.status === 'passed').length;
  const attentionDocsCount = documents.filter((d) => d.status === 'needs_attention').length;

  const recentActivity = activeApp?.activity || [];

  const isBrandNewUser = documents.length === 0 && applications.length === 0;

  return (
    <div className="space-y-6">
      {/* Welcome Banner */}
      <div className="flex flex-col justify-between gap-4 rounded-[var(--radius-lg)] border border-[var(--color-border)] bg-white p-5 sm:flex-row sm:items-center sm:p-6">
        <div>
          <h2 className="text-xl sm:text-2xl font-bold text-[var(--color-primary-navy)]">
            Welcome back, {user?.fullName || 'Student'}
          </h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Let&apos;s make sure your documents are ready for your application.
            {user?.college ? ` · ${user.college}` : ''}
            {user?.course ? ` (${user.course})` : ''}
          </p>
        </div>
        <div className="shrink-0">
          <Link to="/documents/upload">
            <Button leftIcon={<Upload className="h-4 w-4" />}>Upload Documents</Button>
          </Link>
        </div>
      </div>

      {isBrandNewUser ? (
        <EmptyState
          icon={FolderKanban}
          title="Start preparing your first scholarship checklist"
          description="Create an application checklist for your target scholarship or upload your documents to run preliminary readability and name consistency checks."
          action={
            <div className="flex flex-wrap justify-center gap-3">
              <Link to="/applications/new">
                <Button>Create Application Checklist</Button>
              </Link>
              <Link to="/documents/upload">
                <Button variant="outline">Upload a Document</Button>
              </Link>
            </div>
          }
        />
      ) : (
        <>
          {/* Status Summary Cards */}
          <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
            <Card>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                  Total Documents
                </p>
                <FileText className="h-4 w-4 text-[var(--color-primary-blue)]" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[var(--color-text-main)]">{totalDocs}</p>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">Stored in library</p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[var(--color-text-secondary)]">Checked</p>
                <CheckCircle2 className="h-4 w-4 text-[var(--color-success)]" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[var(--color-success)]">
                {checkedDocsCount}
              </p>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                Preliminary checks passed
              </p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[var(--color-text-secondary)]">
                  Needs Attention
                </p>
                <AlertTriangle className="h-4 w-4 text-[var(--color-warning)]" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[var(--color-warning)]">
                {attentionDocsCount}
              </p>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">Review flagged items</p>
            </Card>

            <Card>
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-[var(--color-text-secondary)]">Missing</p>
                <FileX2 className="h-4 w-4 text-[var(--color-error)]" aria-hidden="true" />
              </div>
              <p className="mt-2 text-2xl font-bold text-[var(--color-error)]">{missingCount}</p>
              <p className="mt-1 text-xs text-[var(--color-text-muted)]">
                Checklist items pending upload
              </p>
            </Card>
          </div>

          {/* Readiness Card + Current Application Card */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader
                title="Application Readiness"
                subtitle="Checklist readiness — not official eligibility or approval."
                action={
                  <Badge tone={readinessScore >= 80 ? 'success' : 'warning'}>
                    {readinessScore}% Ready
                  </Badge>
                }
              />

              <div className="mb-4">
                <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-bg-muted)]">
                  <div
                    className="h-full rounded-full bg-[var(--color-primary-blue)] transition-all"
                    style={{ width: `${readinessScore}%` }}
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 sm:grid-cols-5">
                {[
                  { label: 'Required', value: requiredCount },
                  { label: 'Uploaded', value: uploadedCount },
                  { label: 'Checked', value: checkedPassedCount },
                  { label: 'Pending Check', value: pendingCheckCount },
                  { label: 'Potential Issues', value: issueCount },
                ].map((stat) => (
                  <div
                    key={stat.label}
                    className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-3"
                  >
                    <p className="text-[11px] font-medium text-[var(--color-text-secondary)]">
                      {stat.label}
                    </p>
                    <p className="mt-1 text-lg font-bold text-[var(--color-text-main)]">
                      {stat.value}
                    </p>
                  </div>
                ))}
              </div>
            </Card>

            <Card className="lg:col-span-5 flex flex-col justify-between">
              <div>
                <CardHeader
                  title="Current Application"
                  subtitle={activeApp ? `Academic Year ${activeApp.academicYear}` : 'No active application'}
                  action={
                    activeApp ? (
                      <Badge
                        tone={APPLICATION_STATUS_META[activeApp.status]?.tone || 'info'}
                      >
                        {APPLICATION_STATUS_META[activeApp.status]?.label || 'In Progress'}
                      </Badge>
                    ) : null
                  }
                />

                {activeApp ? (
                  <div className="space-y-3">
                    <p className="text-base font-semibold text-[var(--color-primary-navy)]">
                      {activeApp.name}
                    </p>
                    <p className="text-xs text-[var(--color-text-secondary)]">
                      {uploadedCount} of {requiredCount} required documents uploaded
                      {issueCount > 0 ? ` · ${issueCount} item(s) need attention` : ''}
                    </p>
                  </div>
                ) : (
                  <p className="text-sm text-[var(--color-text-secondary)]">
                    Create an application to track scheme-specific document requirements.
                  </p>
                )}
              </div>

              <div className="mt-5 flex flex-wrap gap-2.5">
                {activeApp ? (
                  <>
                    <Link to="/checklist">
                      <Button size="sm" variant="primary">
                        View Checklist
                      </Button>
                    </Link>
                    <Link to={`/applications/${activeApp.id}`}>
                      <Button size="sm" variant="outline">
                        Continue Application
                      </Button>
                    </Link>
                  </>
                ) : (
                  <Link to="/applications/new">
                    <Button size="sm">Create Application</Button>
                  </Link>
                )}
              </div>
            </Card>
          </div>

          {/* Quick Actions */}
          <Card>
            <CardHeader title="Quick Actions" subtitle="Jump directly to common preparation tasks." />
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <Link
                to="/documents/upload"
                className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-3.5 hover:border-[var(--color-primary-blue)] hover:bg-[var(--color-primary-light)]/40"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium text-[var(--color-text-main)]">
                  <Upload className="h-4 w-4 text-[var(--color-primary-blue)]" />
                  Upload Document
                </span>
                <ArrowRight className="h-4 w-4 text-[var(--color-text-muted)]" />
              </Link>
              <Link
                to="/checklist"
                className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-3.5 hover:border-[var(--color-primary-blue)] hover:bg-[var(--color-primary-light)]/40"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium text-[var(--color-text-main)]">
                  <CheckSquare className="h-4 w-4 text-[var(--color-primary-blue)]" />
                  View Checklist
                </span>
                <ArrowRight className="h-4 w-4 text-[var(--color-text-muted)]" />
              </Link>
              <Link
                to="/verification"
                className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-3.5 hover:border-[var(--color-primary-blue)] hover:bg-[var(--color-primary-light)]/40"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium text-[var(--color-text-main)]">
                  <GitCompareArrows className="h-4 w-4 text-[var(--color-primary-blue)]" />
                  Start Comparison
                </span>
                <ArrowRight className="h-4 w-4 text-[var(--color-text-muted)]" />
              </Link>
              <Link
                to="/applications"
                className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-3.5 hover:border-[var(--color-primary-blue)] hover:bg-[var(--color-primary-light)]/40"
              >
                <span className="flex items-center gap-2.5 text-sm font-medium text-[var(--color-text-main)]">
                  <FolderKanban className="h-4 w-4 text-[var(--color-primary-blue)]" />
                  View Applications
                </span>
                <ArrowRight className="h-4 w-4 text-[var(--color-text-muted)]" />
              </Link>
            </div>
          </Card>

          {/* Document Status Overview & Recent Activity */}
          <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
            <Card className="lg:col-span-7">
              <CardHeader
                title="Document Status Overview"
                subtitle="Latest status of your uploaded and required documents."
                action={
                  <Link
                    to="/documents"
                    className="text-xs font-medium text-[var(--color-primary-blue)] hover:underline"
                  >
                    Manage all
                  </Link>
                }
              />

              <div className="divide-y divide-[var(--color-border)]">
                {documents.slice(0, 5).map((doc) => {
                  const meta = DOCUMENT_STATUS_META[doc.status] || DOCUMENT_STATUS_META.uploaded;
                  return (
                    <div
                      key={doc.id}
                      className="flex flex-wrap items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0">
                        <Link
                          to={`/documents/${doc.id}`}
                          className="block truncate text-sm font-medium text-[var(--color-text-main)] hover:text-[var(--color-primary-blue)]"
                        >
                          {getCategoryLabel(doc.category)}
                        </Link>
                        <p className="truncate text-xs text-[var(--color-text-secondary)]">
                          {doc.name}
                        </p>
                      </div>
                      <div className="flex items-center gap-2.5">
                        <Badge tone={meta.tone}>{meta.label}</Badge>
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
                {missingCount > 0 &&
                  applicableItems
                    .filter((i) => i.status === 'missing')
                    .map((item) => (
                      <div
                        key={item.id}
                        className="flex flex-wrap items-center justify-between gap-3 py-3 last:pb-0"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[var(--color-text-main)]">
                            {item.name}
                          </p>
                          <p className="text-xs text-[var(--color-text-secondary)]">
                            Required for {activeApp?.name}
                          </p>
                        </div>
                        <div className="flex items-center gap-2.5">
                          <Badge tone="error">Missing</Badge>
                          <Link
                            to={`/documents/upload?category=${item.category}`}
                            className="text-xs font-medium text-[var(--color-primary-blue)] hover:underline"
                          >
                            Upload
                          </Link>
                        </div>
                      </div>
                    ))}
              </div>
            </Card>

            <Card className="lg:col-span-5">
              <CardHeader title="Recent Activity" subtitle="Latest updates across your workspace." />
              {recentActivity.length === 0 ? (
                <p className="text-sm text-[var(--color-text-secondary)]">No recent activity yet.</p>
              ) : (
                <ol className="space-y-4">
                  {recentActivity.slice(0, 5).map((act) => (
                    <li key={act.id} className="flex items-start gap-3">
                      <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary-blue)]">
                        <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                      </div>
                      <div className="min-w-0">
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
        </>
      )}
    </div>
  );
}

