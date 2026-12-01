import { Loader2 } from 'lucide-react';

export function Skeleton({ className = '' }) {
  return (
    <div
      className={`animate-pulse rounded-[var(--radius-md)] bg-[var(--color-bg-muted)] ${className}`}
      aria-hidden="true"
    />
  );
}

export function PageSkeleton() {
  return (
    <div className="space-y-6" aria-busy="true" aria-label="Loading content">
      <div className="space-y-2">
        <Skeleton className="h-7 w-56" />
        <Skeleton className="h-4 w-80 max-w-full" />
      </div>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
        <Skeleton className="h-24" />
      </div>
      <Skeleton className="h-64 w-full" />
    </div>
  );
}

export function Loader({ label = 'Loading...' }) {
  return (
    <div className="flex items-center justify-center gap-2.5 py-10 text-sm text-[var(--color-text-secondary)]">
      <Loader2 className="h-5 w-5 animate-spin text-[var(--color-primary-blue)]" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

