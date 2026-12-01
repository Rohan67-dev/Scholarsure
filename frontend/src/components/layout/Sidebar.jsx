import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderKanban,
  Files,
  GitCompareArrows,
  CheckSquare,
  Bell,
  User,
  Settings,
  HelpCircle,
  LogOut,
  X,
} from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';

const PRIMARY_NAV = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/applications', label: 'My Applications', icon: FolderKanban },
  { to: '/documents', label: 'My Documents', icon: Files },
  { to: '/verification', label: 'Verification', icon: GitCompareArrows },
  { to: '/checklist', label: 'Checklist', icon: CheckSquare },
  { to: '/notifications', label: 'Notifications', icon: Bell, badgeKey: 'unreadCount' },
];

const SECONDARY_NAV = [
  { to: '/profile', label: 'Profile', icon: User },
  { to: '/settings', label: 'Settings', icon: Settings },
  { to: '/help', label: 'Help', icon: HelpCircle },
];

export function Sidebar({ isOpen, onClose, unreadCount = 0, onLogoutClick }) {
  const renderLink = (item) => {
    const Icon = item.icon;
    const badgeValue = item.badgeKey === 'unreadCount' && unreadCount > 0 ? unreadCount : null;

    return (
      <NavLink
        key={item.to}
        to={item.to}
        onClick={onClose}
        className={({ isActive }) =>
          `flex items-center justify-between rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium transition-colors ${
            isActive
              ? 'bg-[var(--color-primary-light)] text-[var(--color-primary-navy)]'
              : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-main)]'
          }`
        }
      >
        <span className="flex items-center gap-3">
          <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{item.label}</span>
        </span>
        {badgeValue !== null && (
          <span className="rounded-full bg-[var(--color-primary-blue)] px-2 py-0.5 text-[11px] font-semibold text-white">
            {badgeValue}
          </span>
        )}
      </NavLink>
    );
  };

  const sidebarContent = (
    <div className="flex h-full flex-col justify-between bg-white">
      <div>
        <div className="flex h-16 items-center justify-between border-b border-[var(--color-border)] px-4">
          <BrandLogo size="sm" showTagline />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close sidebar"
            className="rounded-[var(--radius-sm)] p-1.5 text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] lg:hidden cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="space-y-1 p-3" aria-label="Workspace navigation">
          {PRIMARY_NAV.map(renderLink)}
        </nav>

        <div className="mx-3 my-2 border-t border-[var(--color-border)]" />

        <nav className="space-y-1 p-3" aria-label="Account navigation">
          {SECONDARY_NAV.map(renderLink)}
        </nav>
      </div>

      <div className="border-t border-[var(--color-border)] p-3">
        <button
          type="button"
          onClick={onLogoutClick}
          className="flex w-full items-center gap-3 rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium text-[var(--color-error)] hover:bg-[var(--color-error-light)]/60 cursor-pointer"
        >
          <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop persistent sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-[var(--sidebar-width)] lg:border-r lg:border-[var(--color-border)]">
        {sidebarContent}
      </aside>

      {/* Mobile & Tablet drawer */}
      {isOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden" role="dialog" aria-modal="true" aria-label="Navigation menu">
          <div
            className="fixed inset-0 bg-[#163a63]/40"
            onClick={onClose}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] border-r border-[var(--color-border)] shadow-[var(--shadow-md)]">
            {sidebarContent}
          </aside>
        </div>
      )}
    </>
  );
}

