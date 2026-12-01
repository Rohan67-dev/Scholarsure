import { Link, Outlet } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { BrandLogo } from '../common/BrandLogo';
import { DisclaimerBanner } from '../common/DisclaimerBanner';

export function AuthLayout() {
  return (
    <div className="flex min-h-screen flex-col bg-[var(--color-bg-main)]">
      <header className="border-b border-[var(--color-border)] bg-white">
        <div className="mx-auto flex h-16 max-w-5xl items-center justify-between px-4 sm:px-6">
          <Link to="/" aria-label="Return to homepage">
            <BrandLogo showTagline />
          </Link>
          <Link
            to="/"
            className="inline-flex items-center gap-1.5 text-sm font-medium text-[var(--color-text-secondary)] hover:text-[var(--color-primary-blue)]"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            <span>Back to Home</span>
          </Link>
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center justify-center px-4 py-8 sm:px-6">
        <div className="w-full max-w-md space-y-5">
          <Outlet />
          <DisclaimerBanner compact />
        </div>
      </main>
    </div>
  );
}

