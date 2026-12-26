import React from 'react';

interface SectionCardProps {
  children: React.ReactNode;
  amoled: boolean;
  className?: string;
}

/** A card with a thin outline in AMOLED mode so surfaces stay separate on true black. */
export function SectionCard({ children, amoled, className = '' }: SectionCardProps) {
  return (
    <div
      className={`w-full rounded-2xl overflow-hidden ${className}`}
      style={{
        backgroundColor: 'var(--bm-container)',
        border: amoled ? '1px solid var(--bm-outline-variant)' : '1px solid transparent',
      }}
    >
      {children}
    </div>
  );
}

interface SwitchRowProps {
  title: string;
  subtitle: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
}

export function SwitchRow({ title, subtitle, checked, onChange }: SwitchRowProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="w-full flex items-center justify-between gap-4 px-4 py-3.5 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5 min-h-[60px]"
    >
      <div className="min-w-0 flex-1">
        <div
          className="text-[15px] font-medium leading-snug"
          style={{ color: 'var(--bm-on-surface)' }}
        >
          {title}
        </div>
        <div
          className="text-[13px] leading-snug mt-0.5"
          style={{ color: 'var(--bm-on-surface-variant)' }}
        >
          {subtitle}
        </div>
      </div>
      <span
        aria-hidden="true"
        className="relative inline-flex h-8 w-[52px] shrink-0 items-center rounded-full transition-colors duration-200"
        style={{
          backgroundColor: checked ? 'var(--bm-primary)' : 'var(--bm-highest)',
          border: checked ? '2px solid var(--bm-primary)' : '2px solid var(--bm-outline)',
        }}
      >
        <span
          className="inline-block rounded-full transition-transform duration-200"
          style={{
            width: checked ? 24 : 16,
            height: checked ? 24 : 16,
            backgroundColor: checked ? 'var(--bm-on-primary)' : 'var(--bm-outline)',
            transform: checked ? 'translateX(22px)' : 'translateX(4px)',
          }}
        />
      </span>
    </button>
  );
}

interface FilterChipProps {
  label: string;
  selected: boolean;
  onClick: () => void;
}

export function FilterChip({ label, selected, onClick }: FilterChipProps) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onClick}
      className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-lg text-[13px] font-medium whitespace-nowrap shrink-0 transition-colors"
      style={{
        backgroundColor: selected ? 'var(--bm-secondary-container)' : 'transparent',
        color: selected ? 'var(--bm-on-secondary-container)' : 'var(--bm-on-surface-variant)',
        border: selected ? '1px solid transparent' : '1px solid var(--bm-outline)',
      }}
    >
      {selected && (
        <svg
          width="16"
          height="16"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.5"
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
}
