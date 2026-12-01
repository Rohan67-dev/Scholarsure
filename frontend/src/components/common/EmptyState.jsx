import { FolderOpen } from 'lucide-react';

export function EmptyState({
  icon = FolderOpen,
  title,
  description,
  action = null,
  className = '',
}) {
  const IconComponent = icon;
  return (
    <div
      className={`flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-[var(--color-border-strong)] bg-white px-6 py-12 text-center ${className}`}
    >
      <div
        className="mb-3 flex h-12 w-12 items-center justify-center rounded-full bg-[var(--color-primary-light)] text-[var(--color-primary-blue)]"
        aria-hidden="true"
      >
        <IconComponent className="h-6 w-6" />
      </div>
      <h3 className="text-base font-semibold text-[var(--color-text-main)]">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-md text-sm text-[var(--color-text-secondary)]">
          {description}
        </p>
      )}
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
}

