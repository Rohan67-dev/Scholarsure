import { forwardRef, useId } from 'react';

export const Input = forwardRef(function Input(
  {
    label,
    error,
    helperText,
    required = false,
    id,
    className = '',
    rightElement = null,
    ...props
  },
  ref
) {
  const generatedId = useId();
  const inputId = id || generatedId;
  const errorId = `${inputId}-error`;
  const helperId = `${inputId}-helper`;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={inputId}
          className="mb-1.5 block text-sm font-medium text-[var(--color-text-main)]"
        >
          {label}
          {required && (
            <span className="ml-1 text-[var(--color-error)]" aria-hidden="true">
              *
            </span>
          )}
        </label>
      )}
      <div className="relative">
        <input
          ref={ref}
          id={inputId}
          aria-invalid={error ? 'true' : 'false'}
          aria-describedby={error ? errorId : helperText ? helperId : undefined}
          className={`w-full rounded-[var(--radius-md)] border bg-white px-3.5 py-2.5 text-sm text-[var(--color-text-main)] placeholder:text-[var(--color-text-muted)] transition-colors focus:border-[var(--color-primary-blue)] focus:outline-none disabled:bg-[var(--color-bg-muted)] disabled:cursor-not-allowed ${
            rightElement ? 'pr-10' : ''
          } ${
            error
              ? 'border-[var(--color-error)] bg-[var(--color-error-light)]/20'
              : 'border-[var(--color-border)]'
          } ${className}`}
          {...props}
        />
        {rightElement && (
          <div className="absolute inset-y-0 right-0 flex items-center pr-2.5">
            {rightElement}
          </div>
        )}
      </div>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs font-medium text-[var(--color-error)]">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p id={helperId} className="mt-1.5 text-xs text-[var(--color-text-secondary)]">
          {helperText}
        </p>
      )}
    </div>
  );
});

