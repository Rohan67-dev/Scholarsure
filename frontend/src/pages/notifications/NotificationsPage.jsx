import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Bell, CheckCheck, FileWarning, FileCheck2, Clock, CheckSquare, FileUp } from 'lucide-react';
import { useNotificationStore } from '../../store/notificationStore';
import { formatRelativeTime } from '../../utils/formatting';
import { Card } from '../../components/common/Card';
import { Badge } from '../../components/common/Badge';
import { Button } from '../../components/common/Button';
import { EmptyState } from '../../components/common/EmptyState';
import { ErrorState } from '../../components/common/ErrorState';
import { PageSkeleton } from '../../components/common/Loader';
import { useToast } from '../../hooks/useToast';

const TYPE_FILTERS = [
  { value: 'all', label: 'All' },
  { value: 'potential_issue', label: 'Potential Issues' },
  { value: 'missing_document', label: 'Missing Documents' },
  { value: 'document_uploaded', label: 'Uploads' },
  { value: 'checking_completed', label: 'Checks Completed' },
  { value: 'expiry_reminder', label: 'Expiry Reminders' },
  { value: 'checklist_update', label: 'Checklist Updates' },
];

const TYPE_META = {
  potential_issue: { Icon: FileWarning, tone: 'warning', label: 'Potential Issue' },
  missing_document: { Icon: FileWarning, tone: 'error', label: 'Missing Document' },
  document_uploaded: { Icon: FileUp, tone: 'info', label: 'Uploaded' },
  checking_completed: { Icon: FileCheck2, tone: 'success', label: 'Check Completed' },
  expiry_reminder: { Icon: Clock, tone: 'warning', label: 'Expiry Reminder' },
  checklist_update: { Icon: CheckSquare, tone: 'info', label: 'Checklist Update' },
};

export function NotificationsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const {
    notifications,
    isLoading,
    error,
    fetchNotifications,
    markAsRead,
    markAllAsRead,
  } = useNotificationStore();

  const [typeFilter, setTypeFilter] = useState('all');

  useEffect(() => {
    fetchNotifications().catch(() => {});
  }, [fetchNotifications]);

  const filtered = useMemo(() => {
    if (typeFilter === 'all') return notifications;
    return notifications.filter((n) => n.type === typeFilter);
  }, [notifications, typeFilter]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const handleOpenNotification = async (notif) => {
    if (!notif.read) {
      await markAsRead(notif.id).catch(() => {});
    }
    if (notif.link) {
      navigate(notif.link);
    }
  };

  const handleMarkAll = async () => {
    try {
      await markAllAsRead();
      toast.success('All notifications marked as read.');
    } catch (err) {
      toast.error(err.message || 'Unable to update notifications.');
    }
  };

  if (isLoading && notifications.length === 0) {
    return <PageSkeleton />;
  }

  if (error) {
    return (
      <ErrorState
        title="Unable to load notifications"
        message={error}
        onRetry={() => fetchNotifications()}
      />
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div>
          <h2 className="text-2xl font-bold text-[var(--color-primary-navy)]">Notifications</h2>
          <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
            Updates on document uploads, preliminary checks, expiry reminders, and checklist gaps.
          </p>
        </div>
        {unreadCount > 0 && (
          <Button
            variant="outline"
            size="sm"
            onClick={handleMarkAll}
            leftIcon={<CheckCheck className="h-4 w-4" />}
          >
            Mark All as Read ({unreadCount})
          </Button>
        )}
      </div>

      {/* Filter Pills */}
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label="Filter notifications">
        {TYPE_FILTERS.map((f) => (
          <button
            key={f.value}
            type="button"
            role="tab"
            aria-selected={typeFilter === f.value}
            onClick={() => setTypeFilter(f.value)}
            className={`rounded-full px-3 py-1.5 text-xs font-medium transition-colors cursor-pointer ${
              typeFilter === f.value
                ? 'bg-[var(--color-primary-navy)] text-white'
                : 'border border-[var(--color-border)] bg-white text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <EmptyState
          icon={Bell}
          title="No notifications in this view"
          description="You are all caught up. Updates about your documents and checklists will appear here."
        />
      ) : (
        <Card padding="p-0" className="divide-y divide-[var(--color-border)] overflow-hidden">
          {filtered.map((notif) => {
            const meta = TYPE_META[notif.type] || TYPE_META.checklist_update;
            const Icon = meta.Icon;
            return (
              <div
                key={notif.id}
                className={`flex flex-col justify-between gap-3 p-4 transition-colors sm:flex-row sm:items-center ${
                  notif.read ? 'bg-white' : 'bg-[var(--color-primary-light)]/35'
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleOpenNotification(notif)}
                  className="flex flex-1 items-start gap-3 text-left cursor-pointer"
                >
                  <div className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[var(--color-bg-muted)] text-[var(--color-primary-navy)]">
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </div>
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      {!notif.read && (
                        <span
                          className="h-2 w-2 rounded-full bg-[var(--color-primary-blue)]"
                          aria-label="Unread"
                        />
                      )}
                      <p className="text-sm font-semibold text-[var(--color-text-main)]">
                        {notif.title}
                      </p>
                      <Badge tone={meta.tone}>{meta.label}</Badge>
                    </div>
                    <p className="text-xs sm:text-sm text-[var(--color-text-secondary)]">
                      {notif.message}
                    </p>
                    <p className="text-[11px] text-[var(--color-text-muted)]">
                      {formatRelativeTime(notif.createdAt)}
                    </p>
                  </div>
                </button>

                {!notif.read && (
                  <Button
                    size="sm"
                    variant="text"
                    onClick={() => markAsRead(notif.id)}
                    className="self-end sm:self-center shrink-0"
                  >
                    Mark as read
                  </Button>
                )}
              </div>
            );
          })}
        </Card>
      )}
    </div>
  );
}

