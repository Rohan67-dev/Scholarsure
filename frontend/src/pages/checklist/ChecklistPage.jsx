import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import {
  CheckSquare,
  Upload,
  Eye,
  FileBarChart,
  Plus,
  MinusCircle,
  RotateCcw,
} from 'lucide-react';
import { useApplicationStore } from '../../store/applicationStore';
import { Card, CardHeader } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { Select } from '../../components/common/Select';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { PageSkeleton } from '../../components/common/Loader';
import { useToast } from '../../hooks/useToast';

const ITEM_STATUS_META = {
  complete: { label: 'Complete', tone: 'success' },
  uploaded: { label: 'Uploaded', tone: 'info' },
  needs_attention: { label: 'Needs Attention', tone: 'warning' },
  missing: { label: 'Missing', tone: 'error' },
  not_applicable: { label: 'Not Applicable', tone: 'neutral' },
};

export function ChecklistPage() {
  const [searchParams] = useSearchParams();
  const requestedAppId = searchParams.get('appId');
  const toast = useToast();

  const {
    applications,
    currentApplication,
    isLoading,
    error,
    fetchApplications,
    setCurrentApplication,
    updateChecklistItem,
  } = useApplicationStore();

  const [updatingItemId, setUpdatingItemId] = useState(null);

  useEffect(() => {
    fetchApplications()
      .then((list) => {
        if (requestedAppId) {
          const match = list.find((a) => a.id === requestedAppId);
          if (match) setCurrentApplication(match);
        }
      })
      .catch(() => {});
  }, [fetchApplications, requestedAppId, setCurrentApplication]);

  const activeApp = currentApplication || applications[0] || null;

  const handleToggleNotApplicable = async (item) => {
    if (!activeApp) return;
    setUpdatingItemId(item.id);
    try {
      const nextStatus =
        item.status === 'not_applicable'
          ? item.documentId
            ? 'uploaded'
            : 'missing'
          : 'not_applicable';

      await updateChecklistItem(activeApp.id, item.id, { status: nextStatus });
      toast.info(
        nextStatus === 'not_applicable'
          ? `${item.name} marked as Not Applicable.`
          : `${item.name} restored to checklist.`
      );
    } catch (err) {
      toast.error(err.message || 'Unable to update checklist item.');
    } finally {
      setUpdatingItemId(null);
    }
  };

  if (isLoading && applications.length === 0) {
    return <PageSkeleton />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load checklist"
        message={error}
        onRetry={() => fetchApplications()}
      />
    );
  }

  if (!activeApp) {
    return (
      <EmptyState
        icon={CheckSquare}
        title="No scholarship checklist yet"
        description="Create an application first to generate your customized document requirement checklist."
        action={
          <Link to="/applications/new">
            <Button leftIcon={<Plus className="h-4 w-4" />}>Create Application</Button>
          </Link>
        }
      />
    );
  }

  const checklist = activeApp.checklist || [];
  const applicable = checklist.filter((i) => i.status !== 'not_applicable');
  const completedCount = applicable.filter(
    (i) => i.status === 'complete' || i.status === 'uploaded'
  ).length;
  const attentionCount = applicable.filter((i) => i.status === 'needs_attention').length;
  const missingCount = applicable.filter((i) => i.status === 'missing').length;
  const pendingReviewTotal = attentionCount + missingCount;
  const progressPct =
    applicable.length > 0 ? Math.round((completedCount / applicable.length) * 100) : 0;

  return (
    <div className="space-y-6">
      {/* Header & Application Switcher */}
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h2 className="text-2xl font-bold text-[var(--color-primary-navy)]">
            Scholarship Checklist
          </h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Track required documents for your selected application. Completing this checklist does
            not confirm official eligibility.
          </p>
        </div>

        <div className="flex flex-wrap items-end gap-3">
          {applications.length > 1 && (
            <div className="w-64">
              <Select
                label="Change Application"
                value={activeApp.id}
                onChange={(e) => {
                  const found = applications.find((a) => a.id === e.target.value);
                  if (found) setCurrentApplication(found);
                }}
                options={applications.map((a) => ({
                  value: a.id,
                  label: `${a.name} (${a.academicYear})`,
                }))}
              />
            </div>
          )}
          <Link to="/applications/new">
            <Button variant="outline" size="sm" leftIcon={<Plus className="h-4 w-4" />}>
              New Application
            </Button>
          </Link>
        </div>
      </div>

      {/* Checklist Summary Card */}
      <Card className="space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div>
            <h3 className="text-lg font-semibold text-[var(--color-primary-navy)]">
              {activeApp.name}
            </h3>
            <p className="text-xs text-[var(--color-text-secondary)]">
              {activeApp.schemeType} · Academic Year {activeApp.academicYear}
            </p>
          </div>
          <Badge tone={pendingReviewTotal === 0 ? 'success' : 'warning'}>
            {progressPct}% Checklist Progress
          </Badge>
        </div>

        <div className="h-2.5 w-full overflow-hidden rounded-full bg-[var(--color-bg-muted)]">
          <div
            className="h-full rounded-full bg-[var(--color-primary-blue)] transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>

        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-3">
            <p className="text-xs text-[var(--color-text-secondary)]">Requirements</p>
            <p className="mt-1 text-lg font-bold text-[var(--color-text-main)]">
              {applicable.length}
            </p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-3">
            <p className="text-xs text-[var(--color-text-secondary)]">Ready / Uploaded</p>
            <p className="mt-1 text-lg font-bold text-[var(--color-success)]">{completedCount}</p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-3">
            <p className="text-xs text-[var(--color-text-secondary)]">Missing</p>
            <p className="mt-1 text-lg font-bold text-[var(--color-error)]">{missingCount}</p>
          </div>
          <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-3">
            <p className="text-xs text-[var(--color-text-secondary)]">Needs Attention</p>
            <p className="mt-1 text-lg font-bold text-[var(--color-warning)]">{attentionCount}</p>
          </div>
        </div>

        <div
          className={`rounded-[var(--radius-md)] border px-4 py-3 text-sm font-medium ${
            pendingReviewTotal === 0
              ? 'border-[#b9e2c9] bg-[var(--color-success-light)] text-[var(--color-success)]'
              : 'border-[#f2d694] bg-[var(--color-warning-light)] text-[var(--color-warning)]'
          }`}
        >
          {pendingReviewTotal === 0
            ? 'Your document checklist is complete. Please confirm all requirements on the official portal before submitting.'
            : `You still have ${pendingReviewTotal} requirement${
                pendingReviewTotal > 1 ? 's' : ''
              } to review.`}
        </div>
      </Card>

      {/* Checklist Items */}
      <Card padding="p-0" className="overflow-hidden">
        <div className="border-b border-[var(--color-border)] px-5 py-4">
          <CardHeader
            title="Required Documents"
            subtitle="Upload missing items, review flagged reports, or mark optional items not applicable."
            className="mb-0"
          />
        </div>

        <div className="divide-y divide-[var(--color-border)]">
          {checklist.map((item) => {
            const meta = ITEM_STATUS_META[item.status] || ITEM_STATUS_META.missing;
            return (
              <div
                key={item.id}
                className="flex flex-col justify-between gap-4 p-5 sm:flex-row sm:items-center"
              >
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h4 className="text-sm sm:text-base font-semibold text-[var(--color-text-main)]">
                      {item.name}
                    </h4>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                    {!item.required && (
                      <span className="text-xs text-[var(--color-text-muted)]">(Optional)</span>
                    )}
                  </div>
                  <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
                    {item.description}
                  </p>
                  {item.issueNote && item.status !== 'not_applicable' && (
                    <p
                      className={`text-xs font-medium ${
                        item.status === 'needs_attention'
                          ? 'text-[var(--color-warning)]'
                          : 'text-[var(--color-error)]'
                      }`}
                    >
                      {item.issueNote}
                    </p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2 shrink-0">
                  {item.documentId && item.status !== 'not_applicable' ? (
                    <>
                      <Link to={`/documents/${item.documentId}`}>
                        <Button size="sm" variant="outline" leftIcon={<Eye className="h-3.5 w-3.5" />}>
                          View
                        </Button>
                      </Link>
                      <Link to={`/documents/${item.documentId}/report`}>
                        <Button
                          size="sm"
                          variant="secondary"
                          leftIcon={<FileBarChart className="h-3.5 w-3.5" />}
                        >
                          Report
                        </Button>
                      </Link>
                      <Link to={`/documents/upload?category=${item.category}`}>
                        <Button size="sm" variant="text">
                          Replace
                        </Button>
                      </Link>
                    </>
                  ) : item.status !== 'not_applicable' ? (
                    <Link to={`/documents/upload?category=${item.category}`}>
                      <Button size="sm" leftIcon={<Upload className="h-3.5 w-3.5" />}>
                        Upload
                      </Button>
                    </Link>
                  ) : null}

                  <Button
                    size="sm"
                    variant="text"
                    isLoading={updatingItemId === item.id}
                    onClick={() => handleToggleNotApplicable(item)}
                    leftIcon={
                      item.status === 'not_applicable' ? (
                        <RotateCcw className="h-3.5 w-3.5" />
                      ) : (
                        <MinusCircle className="h-3.5 w-3.5" />
                      )
                    }
                  >
                    {item.status === 'not_applicable' ? 'Restore' : 'Not Applicable'}
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}

