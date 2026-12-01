import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus, FolderKanban, ArrowRight, Trash2 } from 'lucide-react';
import { useApplicationStore } from '../../store/applicationStore';
import { APPLICATION_STATUS_META } from '../../utils/constants';
import { formatDate } from '../../utils/formatting';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { PageSkeleton } from '../../components/common/Loader';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../hooks/useToast';

export function ApplicationsPage() {
  const toast = useToast();
  const {
    applications,
    isLoading,
    error,
    fetchApplications,
    deleteApplication,
  } = useApplicationStore();

  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    fetchApplications().catch(() => {});
  }, [fetchApplications]);

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setIsDeleting(true);
    try {
      await deleteApplication(deleteTarget.id);
      toast.success('Application checklist deleted.');
      setDeleteTarget(null);
    } catch (err) {
      toast.error(err.message || 'Unable to delete application.');
    } finally {
      setIsDeleting(false);
    }
  };

  if (isLoading && applications.length === 0) {
    return <PageSkeleton />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load applications"
        message={error}
        onRetry={() => fetchApplications()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-[var(--color-primary-navy)]">My Applications</h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Prepare and organize document checklists for your scholarship applications. This tool
            does not submit applications to MahaDBT or official portals.
          </p>
        </div>
        <Link to="/applications/new">
          <Button leftIcon={<Plus className="h-4 w-4" />}>New Application</Button>
        </Link>
      </div>

      {applications.length === 0 ? (
        <EmptyState
          icon={FolderKanban}
          title="No applications created yet"
          description="Select a scholarship template to build your personalized document readiness checklist."
          action={
            <Link to="/applications/new">
              <Button leftIcon={<Plus className="h-4 w-4" />}>Create First Application</Button>
            </Link>
          }
        />
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {applications.map((app) => {
            const meta = APPLICATION_STATUS_META[app.status] || APPLICATION_STATUS_META.in_progress;
            const applicable = (app.checklist || []).filter((i) => i.status !== 'not_applicable');
            const uploadedCount = applicable.filter((i) => i.status !== 'missing').length;
            const completionPct =
              applicable.length > 0
                ? Math.round((uploadedCount / applicable.length) * 100)
                : 0;

            return (
              <Card key={app.id} className="flex flex-col justify-between gap-4">
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h3 className="text-base sm:text-lg font-semibold text-[var(--color-primary-navy)]">
                        {app.name}
                      </h3>
                      <p className="text-xs text-[var(--color-text-secondary)]">
                        {app.schemeType} · Academic Year {app.academicYear}
                      </p>
                    </div>
                    <Badge tone={meta.tone}>{meta.label}</Badge>
                  </div>

                  <div>
                    <div className="mb-1 flex items-center justify-between text-xs">
                      <span className="text-[var(--color-text-secondary)]">
                        Documents: {uploadedCount} / {applicable.length}
                      </span>
                      <span className="font-semibold text-[var(--color-text-main)]">
                        {completionPct}%
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-[var(--color-bg-muted)]">
                      <div
                        className="h-full rounded-full bg-[var(--color-primary-blue)]"
                        style={{ width: `${completionPct}%` }}
                      />
                    </div>
                  </div>

                  <p className="text-xs text-[var(--color-text-muted)]">
                    Created on {formatDate(app.createdAt)}
                  </p>
                </div>

                <div className="flex items-center justify-between border-t border-[var(--color-border)] pt-3">
                  <div className="flex items-center gap-2">
                    <Link to={`/applications/${app.id}`}>
                      <Button size="sm" rightIcon={<ArrowRight className="h-3.5 w-3.5" />}>
                        Continue
                      </Button>
                    </Link>
                    <Link to={`/checklist?appId=${app.id}`}>
                      <Button size="sm" variant="outline">
                        Checklist
                      </Button>
                    </Link>
                  </div>
                  <button
                    type="button"
                    onClick={() => setDeleteTarget(app)}
                    aria-label={`Delete ${app.name}`}
                    className="rounded p-1.5 text-[var(--color-text-muted)] hover:bg-[var(--color-error-light)] hover:text-[var(--color-error)] cursor-pointer"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </Card>
            );
          })}
        </div>
      )}

      <ConfirmDialog
        isOpen={Boolean(deleteTarget)}
        onClose={() => setDeleteTarget(null)}
        onConfirm={handleConfirmDelete}
        title="Delete application checklist?"
        description={`Removing "${deleteTarget?.name || ''}" deletes this application checklist only. Your uploaded documents remain safely stored in My Documents.`}
        confirmLabel="Delete Application"
        isLoading={isDeleting}
      />
    </div>
  );
}

