import { Delete } from 'lucide-react';

interface PinKeypadProps {
  value: string;
  maxLength?: number;
  targetLength?: number;
  disabled?: boolean;
  error?: string;
  onChange: (next: string) => void;
  onSubmit?: () => void;
}

const KEYS = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', 'back'] as const;

export function PinKeypad({
  value,
  maxLength = 8,
  targetLength,
  disabled = false,
  error,
  onChange,
  onSubmit,
}: PinKeypadProps) {
  const effectiveMax = targetLength ?? maxLength;

  const press = (digit: string) => {
    if (disabled || value.length >= effectiveMax) return;
    onChange(value + digit);
  };

  const backspace = () => {
    if (disabled || value.length === 0) return;
    onChange(value.slice(0, -1));
  };

  const dotsCount = targetLength ?? Math.max(4, Math.min(maxLength, Math.max(4, value.length)));

  return (
    <div className="flex flex-col items-center">
      {/* PIN dot indicators */}
      <div
        className="flex items-center justify-center gap-3 h-10 mb-1"
        aria-label={`${value.length} digits entered`}
      >
        {Array.from({ length: dotsCount }).map((_, idx) => {
          const filled = idx < value.length;
          return (
            <span
              key={idx}
              className="w-3.5 h-3.5 rounded-full transition-all duration-150"
              style={{
                backgroundColor: filled
                  ? error
                    ? 'var(--bm-error)'
                    : 'var(--bm-primary)'
                  : 'transparent',
                border: `2px solid ${
                  error
                    ? 'var(--bm-error)'
                    : filled
                      ? 'var(--bm-primary)'
                      : 'var(--bm-outline)'
                }`,
                transform: filled ? 'scale(1.12)' : 'scale(1)',
              }}
            />
          );
        })}
      </div>

      <div className="min-h-[20px] mb-3 text-center">
        {error && (
          <span className="text-[13px] font-medium" style={{ color: 'var(--bm-error)' }}>
            {error}
          </span>
        )}
      </div>

      {/* Numeric keypad grid */}
      <div className="grid grid-cols-3 gap-2.5 w-full max-w-[270px]">
        {KEYS.map((key, idx) => {
          if (key === '') {
            return <div key={`empty-${idx}`} />;
          }
          if (key === 'back') {
            return (
              <button
                key="back"
                type="button"
                aria-label="Backspace"
                onClick={backspace}
                disabled={value.length === 0}
                className="h-14 rounded-2xl flex items-center justify-center transition-transform active:scale-95 disabled:opacity-35 hover:bg-black/5 dark:hover:bg-white/5"
                style={{ color: 'var(--bm-on-surface)' }}
              >
                <Delete size={22} />
              </button>
            );
          }
          return (
            <button
              key={key}
              type="button"
              onClick={() => press(key)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && onSubmit) onSubmit();
              }}
              className="h-14 rounded-2xl text-[22px] font-medium tabular-nums transition-transform active:scale-95 hover:opacity-90"
              style={{
                backgroundColor: 'var(--bm-highest)',
                color: 'var(--bm-on-surface)',
              }}
            >
              {key}
            </button>
          );
        })}
      </div>
    </div>
  );
}
