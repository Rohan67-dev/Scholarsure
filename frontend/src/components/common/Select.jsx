import { forwardRef, useId } from 'react';

export const Select = forwardRef(function Select(
  { label, error, helperText, required = false, id, options = [], placeholder, className = '', children, ...props },
  ref
) {
  const generatedId = useId();
  const selectId = id || generatedId;
  const errorId = `${selectId}-error`;

  return (
    <div className="w-full">
      {label && (
        <label
          htmlFor={selectId}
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
      <select
        ref={ref}
        id={selectId}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={error ? errorId : undefined}
        className={`w-full rounded-[var(--radius-md)] border bg-white px-3.5 py-2.5 text-sm text-[var(--color-text-main)] transition-colors focus:border-[var(--color-primary-blue)] focus:outline-none disabled:bg-[var(--color-bg-muted)] ${
          error ? 'border-[var(--color-error)]' : 'border-[var(--color-border)]'
        } ${className}`}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
        {children}
      </select>
      {error && (
        <p id={errorId} role="alert" className="mt-1.5 text-xs font-medium text-[var(--color-error)]">
          {error}
        </p>
      )}
      {!error && helperText && (
        <p className="mt-1.5 text-xs text-[var(--color-text-secondary)]">{helperText}</p>
      )}
    </div>
  );
});

