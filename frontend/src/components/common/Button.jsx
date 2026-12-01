import { Loader2 } from 'lucide-react';

const VARIANT_CLASSES = {
  primary:
    'bg-[var(--color-primary-blue)] text-white hover:bg-[var(--color-primary-blue-hover)] border border-transparent shadow-xs',
  secondary:
    'bg-[var(--color-primary-light)] text-[var(--color-primary-navy)] hover:bg-[#dce9f8] border border-transparent',
  outline:
    'bg-white text-[var(--color-text-main)] border border-[var(--color-border-strong)] hover:bg-[var(--color-bg-muted)]',
  destructive:
    'bg-[var(--color-error)] text-white hover:bg-[#a62e22] border border-transparent shadow-xs',
  text: 'bg-transparent text-[var(--color-primary-blue)] hover:bg-[var(--color-primary-light)] border border-transparent',
};

const SIZE_CLASSES = {
  sm: 'h-9 px-3 text-sm',
  md: 'h-10 px-4 text-sm',
  lg: 'h-11 px-5 text-base',
};

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  type = 'button',
  isLoading = false,
  disabled = false,
  className = '',
  leftIcon = null,
  rightIcon = null,
  ...props
}) {
  const isDisabled = disabled || isLoading;

  return (
    <button
      type={type}
      disabled={isDisabled}
      className={`inline-flex items-center justify-center gap-2 rounded-[var(--radius-md)] font-medium transition-colors cursor-pointer disabled:opacity-55 disabled:cursor-not-allowed ${
        VARIANT_CLASSES[variant] || VARIANT_CLASSES.primary
      } ${SIZE_CLASSES[size] || SIZE_CLASSES.md} ${className}`}
      {...props}
    >
      {isLoading ? (
        <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      ) : (
        leftIcon
      )}
      <span>{children}</span>
      {!isLoading && rightIcon}
    </button>
  );
}

