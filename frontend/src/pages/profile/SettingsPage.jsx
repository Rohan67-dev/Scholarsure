import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Shield, RotateCcw, Trash2, Sun } from 'lucide-react';
import { useAuthStore } from '../../store/authStore';
import { useDocumentStore } from '../../store/documentStore';
import { useApplicationStore } from '../../store/applicationStore';
import { useNotificationStore } from '../../store/notificationStore';
import { authService } from '../../services/authService';
import { API_CONFIG } from '../../config/brand';
import { Card, CardHeader } from '../../components/common/Card';
import { Input } from '../../components/common/Input';
import { Button } from '../../components/common/Button';
import { ConfirmDialog } from '../../components/common/ConfirmDialog';
import { useToast } from '../../hooks/useToast';

export function SettingsPage() {
  const navigate = useNavigate();
  const toast = useToast();
  const user = useAuthStore((s) => s.user);
  const updateProfile = useAuthStore((s) => s.updateProfile);
  const deleteAccount = useAuthStore((s) => s.deleteAccount);
  const initializeAuth = useAuthStore((s) => s.initializeAuth);
  const fetchDocuments = useDocumentStore((s) => s.fetchDocuments);
  const fetchApplications = useApplicationStore((s) => s.fetchApplications);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);

  const [passwords, setPasswords] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [passwordError, setPasswordError] = useState('');
  const [isChangingPassword, setIsChangingPassword] = useState(false);

  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [isDeletingAccount, setIsDeletingAccount] = useState(false);
  const [isResettingDemo, setIsResettingDemo] = useState(false);

  const [prefs, setPrefs] = useState({
    statusUpdates: user?.preferences?.statusUpdates ?? true,
    checklistUpdates: user?.preferences?.checklistUpdates ?? true,
    expiryReminders: user?.preferences?.expiryReminders ?? true,
  });

  const handlePasswordChange = async (e) => {
    e.preventDefault();
    setPasswordError('');
    if (!passwords.currentPassword || passwords.newPassword.length < 8) {
      setPasswordError('Enter your current password and a new password of at least 8 characters.');
      return;
    }
    if (passwords.newPassword !== passwords.confirmPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    setIsChangingPassword(true);
    try {
      await authService.changePassword({
        currentPassword: passwords.currentPassword,
        newPassword: passwords.newPassword,
      });
      setPasswords({ currentPassword: '', newPassword: '', confirmPassword: '' });
      toast.success('Password updated.');
    } catch (err) {
      setPasswordError(err.message || 'Unable to change password.');
    } finally {
      setIsChangingPassword(false);
    }
  };

  const handleTogglePref = async (key) => {
    const next = { ...prefs, [key]: !prefs[key] };
    setPrefs(next);
    try {
      await updateProfile({ preferences: next });
      toast.success('Notification preference saved.');
    } catch (err) {
      toast.error(err.message || 'Unable to save preference.');
    }
  };

  const handleResetDemo = async () => {
    setIsResettingDemo(true);
    try {
      await authService.resetDemoData();
      await initializeAuth();
      await fetchDocuments();
      await fetchApplications();
      await fetchNotifications();
      toast.success('Demo data reset to initial state.');
    } catch (err) {
      toast.error(err.message || 'Unable to reset demo data.');
    } finally {
      setIsResettingDemo(false);
    }
  };

  const handleDeleteAccount = async () => {
    setIsDeletingAccount(true);
    try {
      await deleteAccount();
      toast.info('Account and local demo data removed.');
      navigate('/', { replace: true });
    } catch (err) {
      toast.error(err.message || 'Unable to delete account.');
    } finally {
      setIsDeletingAccount(false);
      setDeleteDialogOpen(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div>
        <h2 className="text-2xl font-bold text-[var(--color-primary-navy)]">Settings</h2>
        <p className="mt-1 text-sm text-[var(--color-text-secondary)]">
          Manage your account security, notification preferences, and privacy controls.
        </p>
      </div>

      {/* Account */}
      <Card className="space-y-4">
        <CardHeader
          title="Account &amp; Password"
          subtitle={`Signed in as ${user?.email || ''} · ${user?.mobile || ''}`}
          action={
            <Link to="/profile">
              <Button variant="outline" size="sm">
                Update Email / Mobile
              </Button>
            </Link>
          }
        />

        {passwordError && (
          <p role="alert" className="text-xs font-medium text-[var(--color-error)]">
            {passwordError}
          </p>
        )}

        <form onSubmit={handlePasswordChange} className="grid grid-cols-1 gap-4 sm:grid-cols-3">
          <Input
            label="Current Password"
            type="password"
            value={passwords.currentPassword}
            onChange={(e) =>
              setPasswords((prev) => ({ ...prev, currentPassword: e.target.value }))
            }
          />
          <Input
            label="New Password"
            type="password"
            value={passwords.newPassword}
            onChange={(e) => setPasswords((prev) => ({ ...prev, newPassword: e.target.value }))}
          />
          <Input
            label="Confirm New Password"
            type="password"
            value={passwords.confirmPassword}
            onChange={(e) =>
              setPasswords((prev) => ({ ...prev, confirmPassword: e.target.value }))
            }
          />
          <div className="sm:col-span-3">
            <Button type="submit" size="sm" isLoading={isChangingPassword}>
              Change Password
            </Button>
          </div>
        </form>
      </Card>

      {/* Notifications */}
      <Card>
        <CardHeader
          title="Notification Preferences"
          subtitle="Control which updates appear in your notification centre."
        />
        <div className="space-y-3">
          {[
            {
              key: 'statusUpdates',
              title: 'Document status updates',
              desc: 'Alerts when preliminary verification finishes or flags an issue.',
            },
            {
              key: 'checklistUpdates',
              title: 'Checklist updates',
              desc: 'Updates when requirements are added, matched, or still missing.',
            },
            {
              key: 'expiryReminders',
              title: 'Expiry reminders',
              desc: 'Reminders for time-limited certificates such as Income Certificates.',
            },
          ].map((item) => (
            <label
              key={item.key}
              className="flex items-start justify-between gap-4 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-3.5 cursor-pointer"
            >
              <div>
                <p className="text-sm font-medium text-[var(--color-text-main)]">{item.title}</p>
                <p className="text-xs text-[var(--color-text-secondary)]">{item.desc}</p>
              </div>
              <input
                type="checkbox"
                checked={prefs[item.key]}
                onChange={() => handleTogglePref(item.key)}
                className="mt-1 h-4 w-4 accent-[var(--color-primary-blue)]"
              />
            </label>
          ))}
        </div>
      </Card>

      {/* Appearance */}
      <Card>
        <CardHeader title="Appearance" />
        <div className="flex items-center justify-between rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-3.5">
          <div className="flex items-center gap-3">
            <Sun className="h-5 w-5 text-[var(--color-primary-blue)]" />
            <div>
              <p className="text-sm font-medium text-[var(--color-text-main)]">
                Light Mode (Default)
              </p>
              <p className="text-xs text-[var(--color-text-secondary)]">
                High-contrast portal theme designed for clear document reading.
              </p>
            </div>
          </div>
          <span className="text-xs font-semibold text-[var(--color-primary-navy)]">Active</span>
        </div>
      </Card>

      {/* Privacy & Data Controls */}
      <Card className="space-y-4">
        <CardHeader
          title="Privacy &amp; Account Controls"
          subtitle="Manage your uploaded documents, demo data, or account removal."
        />

        <div className="flex items-start gap-3 rounded-[var(--radius-md)] bg-[var(--color-primary-light)]/50 p-3.5 text-xs text-[var(--color-primary-navy)]">
          <Shield className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary-blue)]" />
          <p className="leading-relaxed">
            You remain in control of your documents. Remove individual files anytime in{' '}
            <Link to="/documents" className="font-semibold underline">
              My Documents
            </Link>
            . Only upload documents when you are ready to run preliminary checks.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[var(--color-border)] pt-4">
          {API_CONFIG.useMockApi && (
            <Button
              variant="outline"
              size="sm"
              isLoading={isResettingDemo}
              onClick={handleResetDemo}
              leftIcon={<RotateCcw className="h-4 w-4" />}
            >
              Reset Demo Data
            </Button>
          )}

          <Button
            variant="destructive"
            size="sm"
            onClick={() => setDeleteDialogOpen(true)}
            leftIcon={<Trash2 className="h-4 w-4" />}
          >
            Delete Account
          </Button>
        </div>
      </Card>

      <ConfirmDialog
        isOpen={deleteDialogOpen}
        onClose={() => setDeleteDialogOpen(false)}
        onConfirm={handleDeleteAccount}
        title="Delete your account?"
        description="Deleting your account removes your profile, checklists, and associated document data from this workspace. This action cannot be undone."
        confirmLabel="Delete My Account"
        isLoading={isDeletingAccount}
      />
    </div>
  );
}

