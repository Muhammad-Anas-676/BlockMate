import { useEffect, useState } from 'react';
import { Clock } from 'lucide-react';
import { FilterChip } from './Common';

export const DELAY_PRESETS: Array<[number, string]> = [
  [0, 'None'],
  [30, '30s'],
  [60, '1 min'],
  [300, '5 min'],
];

const PRESET_SET = new Set(DELAY_PRESETS.map(([s]) => s));

export function formatDelay(seconds: number): string {
  const s = Math.max(0, Math.round(seconds));
  if (s === 0) return 'None';
  if (s < 60) return `${s}s`;
  const mins = Math.floor(s / 60);
  const rem = s % 60;
  if (rem === 0) return `${mins} min`;
  return `${mins}m ${rem}s`;
}

interface DelayPickerProps {
  value: number;
  onChange: (seconds: number) => void;
}

/**
 * Shared cooling-off delay selector with presets + expandable Custom duration editor.
 */
export function DelayPicker({ value, onChange }: DelayPickerProps) {
  const isCustomValue = !PRESET_SET.has(value);
  const [customOpen, setCustomOpen] = useState(isCustomValue);
  const [mins, setMins] = useState(() => String(Math.floor(value / 60)));
  const [secs, setSecs] = useState(() => String(value % 60));

  useEffect(() => {
    setMins(String(Math.floor(value / 60)));
    setSecs(String(value % 60));
    if (!PRESET_SET.has(value)) {
      setCustomOpen(true);
    }
  }, [value]);

  const parsedMins = Math.max(0, Math.min(60, parseInt(mins || '0', 10) || 0));
  const parsedSecs = Math.max(0, Math.min(59, parseInt(secs || '0', 10) || 0));
  const draftTotal = Math.min(3600, parsedMins * 60 + parsedSecs);

  const nudge = (deltaSeconds: number) => {
    const next = Math.max(5, Math.min(3600, draftTotal + deltaSeconds));
    setMins(String(Math.floor(next / 60)));
    setSecs(String(next % 60));
  };

  return (
    <div>
      <div className="flex flex-wrap gap-2">
        {DELAY_PRESETS.map(([seconds, label]) => (
          <FilterChip
            key={seconds}
            label={label}
            selected={!customOpen && value === seconds}
            onClick={() => {
              setCustomOpen(false);
              onChange(seconds);
            }}
          />
        ))}
        <FilterChip
          label={isCustomValue ? `Custom (${formatDelay(value)})` : 'Custom'}
          selected={customOpen || isCustomValue}
          onClick={() => setCustomOpen((open) => !open || isCustomValue)}
        />
      </div>

      {/* Smooth 60fps CSS grid expansion for Custom delay editor */}
      <div
        className="grid transition-[grid-template-rows,opacity] duration-250 ease-out"
        style={{
          gridTemplateRows: customOpen ? '1fr' : '0fr',
          opacity: customOpen ? 1 : 0,
        }}
      >
        <div className="overflow-hidden">
          <div
            className="mt-3 p-3.5 rounded-2xl border"
            style={{
              backgroundColor: 'var(--bm-low)',
              borderColor: 'color-mix(in srgb, var(--bm-outline-variant) 55%, transparent)',
            }}
          >
            <div className="flex items-center justify-between gap-2 mb-3">
              <div
                className="flex items-center gap-1.5 text-[13px] font-medium"
                style={{ color: 'var(--bm-on-surface)' }}
              >
                <Clock size={14} style={{ color: 'var(--bm-primary)' }} aria-hidden="true" />
                <span>Custom wait time</span>
              </div>
              <span
                className="text-[12.5px] font-semibold tabular-nums"
                style={{ color: 'var(--bm-primary)' }}
              >
                {draftTotal > 0 ? formatDelay(draftTotal) : '0s'}
              </span>
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <label className="flex flex-col gap-1">
                <span
                  className="text-[11.5px] font-medium"
                  style={{ color: 'var(--bm-on-surface-variant)' }}
                >
                  Minutes (0–60)
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={60}
                  value={mins}
                  onChange={(e) => setMins(e.target.value)}
                  className="h-10 px-3 rounded-xl text-[14px] font-medium tabular-nums outline-none border"
                  style={{
                    backgroundColor: 'var(--bm-lowest)',
                    color: 'var(--bm-on-surface)',
                    borderColor: 'var(--bm-outline-variant)',
                  }}
                />
              </label>

              <label className="flex flex-col gap-1">
                <span
                  className="text-[11.5px] font-medium"
                  style={{ color: 'var(--bm-on-surface-variant)' }}
                >
                  Seconds (0–59)
                </span>
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={59}
                  value={secs}
                  onChange={(e) => setSecs(e.target.value)}
                  className="h-10 px-3 rounded-xl text-[14px] font-medium tabular-nums outline-none border"
                  style={{
                    backgroundColor: 'var(--bm-lowest)',
                    color: 'var(--bm-on-surface)',
                    borderColor: 'var(--bm-outline-variant)',
                  }}
                />
              </label>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-1.5">
                {[
                  [15, '+15s'],
                  [60, '+1m'],
                  [300, '+5m'],
                ].map(([delta, label]) => (
                  <button
                    key={label}
                    type="button"
                    onClick={() => nudge(Number(delta))}
                    className="bm-press px-2.5 h-8 rounded-xl text-[12px] font-medium whitespace-nowrap"
                    style={{
                      backgroundColor: 'var(--bm-highest)',
                      color: 'var(--bm-on-surface)',
                    }}
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button
                type="button"
                disabled={draftTotal === value || draftTotal < 5}
                onClick={() => onChange(draftTotal)}
                className="bm-btn-primary px-4 h-9 rounded-full text-[13px] font-medium whitespace-nowrap disabled:opacity-40"
                style={{
                  backgroundColor: 'var(--bm-primary)',
                  color: 'var(--bm-on-primary)',
                }}
              >
                Apply
              </button>
            </div>
            {draftTotal > 0 && draftTotal < 5 && (
              <p className="mt-2 text-[12px]" style={{ color: 'var(--bm-error)' }}>
                Minimum custom wait is 5 seconds.
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
