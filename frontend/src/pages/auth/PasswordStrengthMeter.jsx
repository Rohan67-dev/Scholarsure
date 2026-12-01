import { Check, Circle } from 'lucide-react';
import { evaluatePasswordStrength } from '../../utils/validation';

export function PasswordStrengthMeter({ password = '' }) {
  const { checks, score, label, tone } = evaluatePasswordStrength(password);

  const barColor =
    tone === 'success'
      ? 'bg-[var(--color-success)]'
      : tone === 'warning'
      ? 'bg-[var(--color-warning)]'
      : 'bg-[var(--color-error)]';

  const items = [
    { key: 'minLength', label: 'At least 8 characters' },
    { key: 'hasUpper', label: 'One uppercase letter (A-Z)' },
    { key: 'hasLower', label: 'One lowercase letter (a-z)' },
    { key: 'hasNumber', label: 'One number (0-9)' },
    { key: 'hasSpecial', label: 'One special character (!@#$...)' },
  ];

  return (
    <div className="rounded-[var(--radius-md)] border border-[var(--color-border)] bg-[var(--color-bg-main)] p-3">
      <div className="mb-2 flex items-center justify-between text-xs">
        <span className="font-medium text-[var(--color-text-secondary)]">Password strength</span>
        <span className="font-semibold text-[var(--color-text-main)]">
          {password ? label : 'Not entered'}
        </span>
      </div>
      <div className="mb-2.5 grid grid-cols-5 gap-1" aria-hidden="true">
        {[1, 2, 3, 4, 5].map((step) => (
          <div
            key={step}
            className={`h-1.5 rounded-full transition-colors ${
              password && score >= step ? barColor : 'bg-[var(--color-border)]'
            }`}
          />
        ))}
      </div>
      <ul className="grid grid-cols-1 gap-1 sm:grid-cols-2">
        {items.map((item) => {
          const met = checks[item.key];
          return (
            <li
              key={item.key}
              className={`flex items-center gap-1.5 text-[11px] ${
                met ? 'text-[var(--color-success)] font-medium' : 'text-[var(--color-text-secondary)]'
              }`}
            >
              {met ? (
                <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
              ) : (
                <Circle className="h-2.5 w-2.5 shrink-0" aria-hidden="true" />
              )}
              <span>{item.label}</span>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

