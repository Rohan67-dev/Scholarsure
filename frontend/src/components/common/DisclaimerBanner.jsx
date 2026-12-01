import { Info } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';

export function DisclaimerBanner({ compact = false, className = '' }) {
  return (
    <div
      className={`flex items-start gap-2.5 rounded-[var(--radius-md)] border border-[#bdd6f4] bg-[var(--color-primary-light)]/70 px-3.5 py-2.5 text-xs text-[var(--color-primary-navy)] ${className}`}
      role="note"
    >
      <Info className="mt-0.5 h-4 w-4 shrink-0 text-[var(--color-primary-blue)]" aria-hidden="true" />
      <p className="leading-relaxed">
        {compact ? BRAND_CONFIG.disclaimerShort : BRAND_CONFIG.disclaimerFull}
      </p>
    </div>
  );
}

