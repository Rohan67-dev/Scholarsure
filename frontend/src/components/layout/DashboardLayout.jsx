import { useEffect, useState } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { Header } from './Header';
import { MobileNavigation } from './MobileNavigation';
import { ConfirmDialog } from '../common/ConfirmDialog';
import { DisclaimerBanner } from '../common/DisclaimerBanner';
import { useAuthStore } from '../../store/authStore';
import { useNotificationStore } from '../../store/notificationStore';
import { useToast } from '../../hooks/useToast';

const ROUTE_TITLES = [
  { prefix: '/dashboard', title: 'Student Dashboard' },
  { prefix: '/applications/new', title: 'New Application' },
  { prefix: '/applications/', title: 'Application Details' },
  { prefix: '/applications', title: 'My Applications' },
  { prefix: '/documents/upload', title: 'Upload Documents' },
  { prefix: '/documents/', title: 'Document Details' },
  { prefix: '/documents', title: 'My Documents' },
  { prefix: '/verification', title: 'Cross-Document Comparison' },
  { prefix: '/checklist', title: 'Scholarship Checklist' },
  { prefix: '/notifications', title: 'Notifications' },
  { prefix: '/profile', title: 'Student Profile' },
  { prefix: '/settings', title: 'Settings' },
  { prefix: '/help', title: 'Help & Support' },
  { prefix: '/support', title: 'Help & Support' },
];

export function DashboardLayout() {
  const location = useLocation();
  const navigate = useNavigate();
  const toast = useToast();
  const logout = useAuthStore((s) => s.logout);
  const notifications = useNotificationStore((s) => s.notifications);
  const fetchNotifications = useNotificationStore((s) => s.fetchNotifications);

  const [sidebarOpen, setSidebarOpen] = useState(false);
  const [logoutModalOpen, setLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    fetchNotifications().catch(() => {});
  }, [fetchNotifications]);

  const unreadCount = notifications.filter((n) => !n.read).length;

  const matchedRoute = ROUTE_TITLES.find((r) => location.pathname.startsWith(r.prefix));
  const pageTitle = matchedRoute ? matchedRoute.title : 'Workspace';

  const handleConfirmLogout = async () => {
    setIsLoggingOut(true);
    try {
      await logout();
      toast.info('You have been signed out.');
      navigate('/login');
    } finally {
      setIsLoggingOut(false);
      setLogoutModalOpen(false);
    }
  };

  return (
    <div className="min-h-screen bg-[var(--color-bg-main)]">
      <Sidebar
        isOpen={sidebarOpen}
        onClose={() => setSidebarOpen(false)}
        unreadCount={unreadCount}
        onLogoutClick={() => setLogoutModalOpen(true)}
      />

      <div className="flex min-h-screen flex-col lg:pl-[var(--sidebar-width)]">
        <Header
          title={pageTitle}
          unreadCount={unreadCount}
          onMenuClick={() => setSidebarOpen(true)}
          onLogoutClick={() => setLogoutModalOpen(true)}
        />

        <main className="flex-1 px-4 py-6 pb-20 sm:px-6 md:pb-8 lg:px-8">
          <div className="mx-auto max-w-6xl space-y-6">
            <Outlet />
            <DisclaimerBanner compact className="mt-8" />
          </div>
        </main>
      </div>

      <MobileNavigation />

      <ConfirmDialog
        isOpen={logoutModalOpen}
        onClose={() => setLogoutModalOpen(false)}
        onConfirm={handleConfirmLogout}
        title="Sign out of MahaSahayak?"
        description="You will be signed out of your current session. Any saved mock progress remains available when you sign back in."
        confirmLabel="Sign Out"
        variant="primary"
        isLoading={isLoggingOut}
      />
    </div>
  );
}

