import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Bell,
  Menu,
  ChevronDown,
  User,
  Settings,
  HelpCircle,
  LogOut,
} from 'lucide-react';
import { useAuthStore } from '../../store/authStore';

export function Header({ title, unreadCount = 0, onMenuClick, onLogoutClick }) {
  const user = useAuthStore((s) => s.user);
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleOutside = (e) => {
      if (dropdownRef.current && !dropdownRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleOutside);
    return () => document.removeEventListener('mousedown', handleOutside);
  }, []);

  const initials = (user?.fullName || 'ST')
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((n) => n[0].toUpperCase())
    .join('');

  return (
    <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-[var(--color-border)] bg-white px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onMenuClick}
          aria-label="Open navigation menu"
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-main)] hover:bg-[var(--color-bg-muted)] lg:hidden cursor-pointer"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="truncate text-base sm:text-lg font-semibold text-[var(--color-text-main)]">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        <Link
          to="/notifications"
          aria-label={`Notifications (${unreadCount} unread)`}
          className="relative inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-main)]"
        >
          <Bell className="h-4 w-4" />
          {unreadCount > 0 && (
            <span className="absolute right-1.5 top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-[var(--color-error)] px-1 text-[10px] font-bold text-white">
              {unreadCount > 9 ? '9+' : unreadCount}
            </span>
          )}
        </Link>

        <div className="relative" ref={dropdownRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((prev) => !prev)}
            aria-expanded={menuOpen}
            aria-haspopup="menu"
            className="flex items-center gap-2 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white px-2.5 py-1.5 text-sm hover:bg-[var(--color-bg-muted)] cursor-pointer"
          >
            <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[var(--color-primary-navy)] text-xs font-semibold text-white">
              {initials}
            </span>
            <span className="hidden sm:inline max-w-[140px] truncate font-medium text-[var(--color-text-main)]">
              {user?.fullName || 'Student'}
            </span>
            <ChevronDown className="h-4 w-4 text-[var(--color-text-secondary)]" aria-hidden="true" />
          </button>

          {menuOpen && (
            <div
              role="menu"
              className="absolute right-0 mt-2 w-52 rounded-[var(--radius-md)] border border-[var(--color-border)] bg-white py-1.5 shadow-[var(--shadow-md)]"
            >
              <div className="border-b border-[var(--color-border)] px-3.5 py-2">
                <p className="truncate text-sm font-medium text-[var(--color-text-main)]">
                  {user?.fullName}
                </p>
                <p className="truncate text-xs text-[var(--color-text-secondary)]">
                  {user?.email}
                </p>
              </div>
              <Link
                to="/profile"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[var(--color-text-main)] hover:bg-[var(--color-bg-muted)]"
              >
                <User className="h-4 w-4 text-[var(--color-text-secondary)]" />
                Profile
              </Link>
              <Link
                to="/settings"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[var(--color-text-main)] hover:bg-[var(--color-bg-muted)]"
              >
                <Settings className="h-4 w-4 text-[var(--color-text-secondary)]" />
                Settings
              </Link>
              <Link
                to="/help"
                role="menuitem"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3.5 py-2 text-sm text-[var(--color-text-main)] hover:bg-[var(--color-bg-muted)]"
              >
                <HelpCircle className="h-4 w-4 text-[var(--color-text-secondary)]" />
                Help
              </Link>
              <div className="my-1 border-t border-[var(--color-border)]" />
              <button
                type="button"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onLogoutClick();
                }}
                className="flex w-full items-center gap-2.5 px-3.5 py-2 text-sm text-[var(--color-error)] hover:bg-[var(--color-error-light)]/60 cursor-pointer"
              >
                <LogOut className="h-4 w-4" />
                Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

