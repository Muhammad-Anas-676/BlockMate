import { memo, ReactNode } from 'react';

interface SectionCardProps {
  children: ReactNode;
  amoled: boolean;
  className?: string;
}

/**
 * 60fps Material 3 surface card using CSS layout/paint containment instead of
 * expensive per-card backdrop-blur readbacks during scrolling.
 */
export const SectionCard = memo(function SectionCard({
  children,
  amoled,
  className = '',
}: SectionCardProps) {
  return (
    <div
      className={`bm-surface-card w-full rounded-[24px] overflow-hidden ${className}`}
      style={{
        backgroundColor: amoled
          ? 'var(--bm-container)'
          : 'color-mix(in srgb, var(--bm-container) 92%, var(--bm-lowest) 8%)',
        border: amoled
          ? '1px solid var(--bm-outline-variant)'
          : '1px solid color-mix(in srgb, var(--bm-outline-variant) 48%, transparent)',
        boxShadow: amoled ? 'none' : '0 8px 24px -18px rgba(0, 0, 0, 0.2)',
      }}
    >
      {children}
    </div>
  );
});

interface SwitchRowProps {
  title: string;
  subtitle: string;
  checked: boolean;
  icon?: ReactNode;
  onChange: (checked: boolean) => void;
}

/**
 * GPU-only animated switch row: thumb stays fixed 24x24 and animates solely via
 * translate3d() + scale(), avoiding layout/paint work on every frame.
 */
export const SwitchRow = memo(function SwitchRow({
  title,
  subtitle,
  checked,
  icon,
  onChange,
}: SwitchRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04] min-h-[64px] group"
    >
      <div className="flex items-center gap-3.5 min-w-0 flex-1">
        {icon && (
          <span
            aria-hidden="true"
            className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-150 group-hover:scale-105"
            style={{
              backgroundColor: checked
                ? 'var(--bm-primary-container)'
                : 'var(--bm-highest)',
              color: checked
                ? 'var(--bm-on-primary-container)'
                : 'var(--bm-on-surface-variant)',
            }}
          >
            {icon}
          </span>
        )}
        <div className="min-w-0 flex-1">
          <div
            className="text-[15px] font-medium leading-snug"
            style={{ color: 'var(--bm-on-surface)' }}
          >
            {title}
          </div>
          <div
            className="text-[13px] leading-snug mt-0.5 truncate"
            style={{ color: 'var(--bm-on-surface-variant)' }}
          >
            {subtitle}
          </div>
        </div>
      </div>

      <span
        aria-hidden="true"
        className="relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full transition-colors duration-180"
        style={{
          backgroundColor: checked ? 'var(--bm-primary)' : 'var(--bm-highest)',
          border: checked ? '2px solid var(--bm-primary)' : '2px solid var(--bm-outline)',
        }}
      >
        <span
          className="bm-switch-thumb inline-block"
          style={{
            backgroundColor: checked ? 'var(--bm-on-primary)' : 'var(--bm-outline)',
            transform: checked
              ? 'translate3d(22px, 0, 0) scale(1)'
              : 'translate3d(2px, 0, 0) scale(0.68)',
          }}
        />
      </span>
    </button>
  );
});

interface FilterChipProps {
  label: string;
  selected: boolean;
  onClick: () => void;
}

export const FilterChip = memo(function FilterChip({
  label,
  selected,
  onClick,
}: FilterChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-full text-[13px] font-medium whitespace-nowrap shrink-0 transition-transform duration-150 active:scale-95"
      style={{
        backgroundColor: selected ? 'var(--bm-secondary-container)' : 'transparent',
        color: selected ? 'var(--bm-on-secondary-container)' : 'var(--bm-on-surface-variant)',
        border: selected
          ? '1px solid color-mix(in srgb, var(--bm-primary) 28%, transparent)'
          : '1px solid var(--bm-outline-variant)',
      }}
    >
      {selected && (
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.8"
          strokeLinecap="round"
          strokeLinejoin="round"
          aria-hidden="true"
        >
          <polyline points="20 6 9 17 4 12" />
        </svg>
      )}
      {label}
    </button>
  );
});
