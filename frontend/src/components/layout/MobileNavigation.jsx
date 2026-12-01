import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  Files,
  CheckSquare,
  GitCompareArrows,
  FolderKanban,
} from 'lucide-react';

const MOBILE_TABS = [
  { to: '/dashboard', label: 'Overview', icon: LayoutDashboard },
  { to: '/documents', label: 'Documents', icon: Files },
  { to: '/checklist', label: 'Checklist', icon: CheckSquare },
  { to: '/verification', label: 'Compare', icon: GitCompareArrows },
  { to: '/applications', label: 'Apps', icon: FolderKanban },
];

export function MobileNavigation() {
  return (
    <nav
      aria-label="Quick mobile navigation"
      className="fixed inset-x-0 bottom-0 z-30 border-t border-[var(--color-border)] bg-white md:hidden"
    >
      <div className="grid grid-cols-5">
        {MOBILE_TABS.map((tab) => {
          const Icon = tab.icon;
          return (
            <NavLink
              key={tab.to}
              to={tab.to}
              className={({ isActive }) =>
                `flex flex-col items-center justify-center gap-0.5 py-2 text-[11px] font-medium ${
                  isActive
                    ? 'text-[var(--color-primary-blue)]'
                    : 'text-[var(--color-text-secondary)]'
                }`
              }
            >
              <Icon className="h-4 w-4" aria-hidden="true" />
              <span>{tab.label}</span>
            </NavLink>
          );
        })}
      </div>
    </nav>
  );
}

