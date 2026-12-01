import { useState } from 'react';
import { Link, NavLink, Outlet } from 'react-router-dom';
import { Menu, X } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { Button } from '../common/Button';
import { BRAND_CONFIG } from '../../config/brand';
import { useAuthStore } from '../../store/authStore';

const NAV_ITEMS = [
  { to: '/', label: 'Home', end: true },
  { to: '/how-it-works', label: 'How It Works' },
  { to: '/features', label: 'Features' },
  { to: '/documents-supported', label: 'Supported Documents' },
  { to: '/faq', label: 'FAQs' },
];

export function PublicLayout() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-bg-main)]">
      {/* Top informational strip */}
      <div className="border-b border-[var(--color-border)] bg-[var(--color-primary-navy)] px-4 py-1.5 text-center text-xs text-slate-100">
        {BRAND_CONFIG.disclaimerShort}
      </div>

      {/* Main navigation bar */}
      <header className="sticky top-0 z-40 border-b border-[var(--color-border)] bg-white">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link to="/" className="focus:outline-none" aria-label={`${BRAND_CONFIG.appName} home`}>
            <BrandLogo showTagline />
          </Link>

          {/* Desktop nav */}
          <nav className="hidden lg:flex items-center gap-1" aria-label="Main navigation">
            {NAV_ITEMS.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  `rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium transition-colors ${
                    isActive
                      ? 'bg-[var(--color-primary-light)] text-[var(--color-primary-navy)]'
                      : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)] hover:text-[var(--color-text-main)]'
                  }`
                }
              >
                {item.label}
              </NavLink>
            ))}
          </nav>

          {/* Desktop actions */}
          <div className="hidden lg:flex items-center gap-2.5">
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button size="sm">Go to Dashboard</Button>
              </Link>
            ) : (
              <>
                <Link to="/login">
                  <Button variant="outline" size="sm">
                    Login
                  </Button>
                </Link>
                <Link to="/register">
                  <Button size="sm">Get Started</Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="inline-flex items-center justify-center rounded-[var(--radius-md)] border border-[var(--color-border)] p-2 text-[var(--color-text-main)] hover:bg-[var(--color-bg-muted)] lg:hidden cursor-pointer"
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile dropdown menu */}
        {mobileMenuOpen && (
          <div className="border-t border-[var(--color-border)] bg-white px-4 py-4 lg:hidden">
            <nav className="flex flex-col gap-1" aria-label="Mobile navigation">
              {NAV_ITEMS.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  end={item.end}
                  onClick={() => setMobileMenuOpen(false)}
                  className={({ isActive }) =>
                    `rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium ${
                      isActive
                        ? 'bg-[var(--color-primary-light)] text-[var(--color-primary-navy)]'
                        : 'text-[var(--color-text-secondary)] hover:bg-[var(--color-bg-muted)]'
                    }`
                  }
                >
                  {item.label}
                </NavLink>
              ))}
            </nav>
            <div className="mt-4 flex flex-col gap-2 border-t border-[var(--color-border)] pt-4">
              {isAuthenticated ? (
                <Link to="/dashboard" onClick={() => setMobileMenuOpen(false)}>
                  <Button className="w-full">Go to Dashboard</Button>
                </Link>
              ) : (
                <>
                  <Link to="/login" onClick={() => setMobileMenuOpen(false)}>
                    <Button variant="outline" className="w-full">
                      Login
                    </Button>
                  </Link>
                  <Link to="/register" onClick={() => setMobileMenuOpen(false)}>
                    <Button className="w-full">Get Started</Button>
                  </Link>
                </>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">
        <Outlet />
      </main>

      <footer className="border-t border-[var(--color-border)] bg-white">
        <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-4">
            <div className="md:col-span-2">
              <BrandLogo showTagline />
              <p className="mt-3 max-w-md text-sm leading-relaxed text-[var(--color-text-secondary)]">
                {BRAND_CONFIG.shortDescription}
              </p>
              <p className="mt-3 text-xs leading-relaxed text-[var(--color-text-muted)]">
                {BRAND_CONFIG.disclaimerFull}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-main)]">
                Platform
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[var(--color-text-secondary)]">
                <li>
                  <Link to="/" className="hover:text-[var(--color-primary-blue)]">
                    About
                  </Link>
                </li>
                <li>
                  <Link to="/how-it-works" className="hover:text-[var(--color-primary-blue)]">
                    How It Works
                  </Link>
                </li>
                <li>
                  <Link to="/features" className="hover:text-[var(--color-primary-blue)]">
                    Features
                  </Link>
                </li>
                <li>
                  <Link
                    to="/documents-supported"
                    className="hover:text-[var(--color-primary-blue)]"
                  >
                    Supported Documents
                  </Link>
                </li>
                <li>
                  <Link to="/faq" className="hover:text-[var(--color-primary-blue)]">
                    FAQ
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--color-text-main)]">
                Policies &amp; Support
              </h3>
              <ul className="mt-3 space-y-2 text-sm text-[var(--color-text-secondary)]">
                <li>
                  <Link to="/privacy" className="hover:text-[var(--color-primary-blue)]">
                    Privacy Policy
                  </Link>
                </li>
                <li>
                  <Link to="/terms" className="hover:text-[var(--color-primary-blue)]">
                    Terms of Use
                  </Link>
                </li>
                <li>
                  <Link to="/disclaimer" className="hover:text-[var(--color-primary-blue)]">
                    Disclaimer
                  </Link>
                </li>
                <li>
                  <Link to="/contact" className="hover:text-[var(--color-primary-blue)]">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-8 flex flex-col items-start justify-between gap-3 border-t border-[var(--color-border)] pt-6 text-xs text-[var(--color-text-muted)] sm:flex-row sm:items-center">
            <p>
              &copy; {new Date().getFullYear()} {BRAND_CONFIG.appName}. Preliminary Student
              Document Assistant.
            </p>
            <p>Not an official government portal.</p>
          </div>
        </div>
      </footer>
    </div>
  );
}

