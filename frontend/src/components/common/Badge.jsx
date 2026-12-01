import {
  CheckCircle2,
  AlertTriangle,
  XCircle,
  Clock,
  Info,
  MinusCircle,
} from 'lucide-react';

const TONE_CLASSES = {
  success:
    'bg-[var(--color-success-light)] text-[var(--color-success)] border-[#b9e2c9]',
  warning:
    'bg-[var(--color-warning-light)] text-[var(--color-warning)] border-[#f2d694]',
  error:
    'bg-[var(--color-error-light)] text-[var(--color-error)] border-[#f3bdb7]',
  info:
    'bg-[var(--color-info-light)] text-[var(--color-primary-blue)] border-[#bdd6f4]',
  neutral:
    'bg-[var(--color-bg-muted)] text-[var(--color-text-secondary)] border-[var(--color-border)]',
};

const TONE_ICONS = {
  success: CheckCircle2,
  warning: AlertTriangle,
  error: XCircle,
  info: Info,
  neutral: Clock,
  muted: MinusCircle,
};

export function Badge({
  children,
  tone = 'neutral',
  showIcon = true,
  icon: CustomIcon = null,
  className = '',
}) {
  const Icon = CustomIcon || TONE_ICONS[tone] || Info;

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-medium leading-5 ${
        TONE_CLASSES[tone] || TONE_CLASSES.neutral
      } ${className}`}
    >
      {showIcon && <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />}
      <span>{children}</span>
    </span>
  );
}

