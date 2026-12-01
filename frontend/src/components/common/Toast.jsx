import { CheckCircle2, AlertTriangle, XCircle, Info, X } from 'lucide-react';
import { useToastStore } from '../../store/toastStore';

const STYLES = {
  success: 'border-[#b9e2c9] bg-[var(--color-success-light)] text-[var(--color-text-main)]',
  warning: 'border-[#f2d694] bg-[var(--color-warning-light)] text-[var(--color-text-main)]',
  error: 'border-[#f3bdb7] bg-[var(--color-error-light)] text-[var(--color-text-main)]',
  info: 'border-[#bdd6f4] bg-[var(--color-info-light)] text-[var(--color-text-main)]',
};

const ICONS = {
  success: { Icon: CheckCircle2, color: 'text-[var(--color-success)]' },
  warning: { Icon: AlertTriangle, color: 'text-[var(--color-warning)]' },
  error: { Icon: XCircle, color: 'text-[var(--color-error)]' },
  info: { Icon: Info, color: 'text-[var(--color-primary-blue)]' },
};

export function ToastContainer() {
  const toasts = useToastStore((s) => s.toasts);
  const removeToast = useToastStore((s) => s.removeToast);

  if (toasts.length === 0) return null;

  return (
    <div
      className="fixed bottom-4 right-4 z-[60] flex w-full max-w-sm flex-col gap-2.5 px-4 sm:px-0"
      aria-live="polite"
      aria-atomic="true"
    >
      {toasts.map((t) => {
        const { Icon, color } = ICONS[t.type] || ICONS.info;
        return (
          <div
            key={t.id}
            role="status"
            className={`flex items-start gap-3 rounded-[var(--radius-md)] border p-3.5 shadow-[var(--shadow-md)] ${
              STYLES[t.type] || STYLES.info
            }`}
          >
            <Icon className={`mt-0.5 h-4 w-4 shrink-0 ${color}`} aria-hidden="true" />
            <div className="min-w-0 flex-1">
              {t.title && <p className="text-xs font-semibold">{t.title}</p>}
              <p className="text-xs text-[var(--color-text-secondary)]">{t.message}</p>
            </div>
            <button
              type="button"
              onClick={() => removeToast(t.id)}
              aria-label="Dismiss notification"
              className="rounded p-0.5 text-[var(--color-text-secondary)] hover:text-[var(--color-text-main)] cursor-pointer"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          </div>
        );
      })}
    </div>
  );
}

