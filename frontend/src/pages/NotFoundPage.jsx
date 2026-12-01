import { Link } from 'react-router-dom';
import { FileQuestion } from 'lucide-react';
import { Button } from '../components/common/Button';
import { useAuthStore } from '../store/authStore';

export function NotFoundPage() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-[var(--color-bg-main)] px-4 text-center">
      <div className="mb-4 flex h-14 w-14 items-center justify-center rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary-blue)]">
        <FileQuestion className="h-7 w-7" aria-hidden="true" />
      </div>
      <p className="text-xs font-semibold uppercase tracking-wider text-[var(--color-primary-blue)]">
        Error 404
      </p>
      <h1 className="mt-1 text-2xl sm:text-3xl font-bold text-[var(--color-primary-navy)]">
        Page not found
      </h1>
      <p className="mt-2 max-w-md text-sm text-[var(--color-text-secondary)]">
        The page you requested could not be found or may have moved.
      </p>
      <div className="mt-6 flex flex-wrap justify-center gap-3">
        <Link to={isAuthenticated ? '/dashboard' : '/'}>
          <Button>{isAuthenticated ? 'Go to Dashboard' : 'Back to Home'}</Button>
        </Link>
        {!isAuthenticated && (
          <Link to="/login">
            <Button variant="outline">Login</Button>
          </Link>
        )}
      </div>
    </div>
  );
}

