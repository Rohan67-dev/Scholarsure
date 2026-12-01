import { FileCheck2 } from 'lucide-react';
import { BRAND_CONFIG } from '../../config/brand';

export function BrandLogo({ size = 'md', showTagline = false, light = false }) {
  const iconSize = size === 'sm' ? 'h-8 w-8' : size === 'lg' ? 'h-10 w-10' : 'h-9 w-9';
  const titleClass =
    size === 'sm' ? 'text-base' : size === 'lg' ? 'text-xl' : 'text-lg';

  return (
    <div className="inline-flex items-center gap-2.5 select-none">
      {BRAND_CONFIG.logo.imageUrl ? (
        <img
          src={BRAND_CONFIG.logo.imageUrl}
          alt={`${BRAND_CONFIG.appName} logo`}
          className={`${iconSize} rounded-[var(--radius-md)] object-contain`}
        />
      ) : (
        <div
          className={`${iconSize} flex items-center justify-center rounded-[var(--radius-md)] bg-[var(--color-primary-navy)] text-white shadow-xs`}
          aria-hidden="true"
        >
          <FileCheck2 className="h-5 w-5" />
        </div>
      )}
      <div className="flex flex-col leading-tight">
        <span
          className={`font-bold tracking-tight ${titleClass} ${
            light ? 'text-white' : 'text-[var(--color-primary-navy)]'
          }`}
        >
          {BRAND_CONFIG.appName}
        </span>
        {showTagline && (
          <span
            className={`text-[11px] font-medium ${
              light ? 'text-slate-200' : 'text-[var(--color-text-secondary)]'
            }`}
          >
            {BRAND_CONFIG.tagline}
          </span>
        )}
      </div>
    </div>
  );
}

