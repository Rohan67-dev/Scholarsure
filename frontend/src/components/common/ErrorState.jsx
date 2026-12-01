import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export function ErrorState({
  title = 'Unable to load this section',
  message = 'A temporary issue prevented us from loading the data. Please try again.',
  onRetry = null,
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-[#f3bdb7] bg-[var(--color-error-light)]/50 px-6 py-10 text-center"
    >
      <div
        className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-[var(--color-error-light)] text-[var(--color-error)]"
        aria-hidden="true"
      >
        <AlertCircle className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold text-[var(--color-text-main)]">{title}</h3>
      <p className="mt-1.5 max-w-md text-sm text-[var(--color-text-secondary)]">{message}</p>
      {onRetry && (
        <div className="mt-4">
          <Button
            variant="outline"
            size="sm"
            onClick={onRetry}
            leftIcon={<RefreshCw className="h-4 w-4" />}
          >
            Try Again
          </Button>
        </div>
      )}
    </div>
  );
}

