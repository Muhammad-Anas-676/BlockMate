import { memo, useMemo, useState } from 'react';
import { Reason } from '../core/rules';
import { StatsBreakdown } from '../data/settings';

interface BreakdownItem {
  key: Reason;
  label: string;
  color: string;
}

const ITEMS: BreakdownItem[] = [
  { key: Reason.OWN_LIST, label: 'My list', color: '#0A6CF5' },
  { key: Reason.SOCIAL, label: 'Social', color: '#7C4DFF' },
  { key: Reason.ADS, label: 'Ads', color: '#F4691E' },
  { key: Reason.ADULT, label: 'Adult', color: '#E53935' },
  { key: Reason.APP, label: 'Apps', color: '#009688' },
];

interface StatsRingProps {
  totalBlocked: number;
  stats: StatsBreakdown;
}

/**
 * 60fps interactive SVG donut ring & category breakdown bars.
 * Bar fills use GPU scaleX() transforms (zero width/layout thrashing).
 */
export const StatsRing = memo(function StatsRing({
  totalBlocked,
  stats,
}: StatsRingProps) {
  const [hovered, setHovered] = useState<Reason | null>(null);

  const radius = 44;
  const circumference = 2 * Math.PI * radius;

  const { sum, segments } = useMemo(() => {
    const total = ITEMS.reduce((acc, item) => acc + (stats[item.key] || 0), 0);
    let cumulative = 0;
    const segs = ITEMS.map((item) => {
      const count = stats[item.key] || 0;
      const fraction = total > 0 ? count / total : 0;
      const dash = fraction * circumference;
      const offset = -cumulative * circumference;
      cumulative += fraction;
      return { ...item, count, fraction, dash, offset };
    });
    return { sum: total, segments: segs };
  }, [stats, circumference]);

  const activeItem = hovered ? ITEMS.find((i) => i.key === hovered) : null;
  const displayNumber = activeItem ? stats[activeItem.key] || 0 : totalBlocked;
  const displayLabel = activeItem ? activeItem.label : 'blocked';

  return (
    <div className="bm-gpu-isolate flex flex-col gap-5 h-full justify-between">
      <div className="flex items-center justify-center pt-1">
        <div className="relative w-36 h-36 flex items-center justify-center">
          <svg
            viewBox="0 0 112 112"
            className="w-full h-full -rotate-90 overflow-visible"
            aria-hidden="true"
          >
            <circle
              cx="56"
              cy="56"
              r={radius}
              fill="none"
              stroke="var(--bm-highest)"
              strokeWidth="10"
            />
            {sum > 0 &&
              segments.map((seg) => {
                if (seg.count === 0) return null;
                const isActive = hovered === seg.key;
                const isDimmed = hovered !== null && !isActive;
                return (
                  <circle
                    key={seg.key}
                    cx="56"
                    cy="56"
                    r={radius}
                    fill="none"
                    stroke={seg.color}
                    strokeWidth={isActive ? 13 : 10}
                    strokeLinecap="round"
                    strokeDasharray={`${Math.max(4, seg.dash - 3)} ${circumference}`}
                    strokeDashoffset={seg.offset}
                    opacity={isDimmed ? 0.28 : 1}
                    className="transition-opacity duration-200 cursor-pointer"
                    onMouseEnter={() => setHovered(seg.key)}
                    onMouseLeave={() => setHovered(null)}
                  />
                );
              })}
          </svg>

          <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none">
            <span
              key={`${hovered ?? 'all'}-${displayNumber}`}
              className="bm-anim-digit text-[30px] font-semibold leading-none tabular-nums"
              style={{ color: activeItem ? activeItem.color : 'var(--bm-on-surface)' }}
            >
              {displayNumber}
            </span>
            <span
              className="text-[11px] font-medium mt-1"
              style={{ color: 'var(--bm-on-surface-variant)' }}
            >
              {displayLabel}
            </span>
          </div>
        </div>
      </div>

      {/* GPU scaleX() category bars */}
      <div className="space-y-2">
        {segments.map((seg) => {
          const scale = seg.count > 0 ? Math.max(0.06, seg.fraction) : 0;
          const isActive = hovered === seg.key;
          return (
            <button
              key={seg.key}
              type="button"
              onMouseEnter={() => setHovered(seg.key)}
              onMouseLeave={() => setHovered(null)}
              onFocus={() => setHovered(seg.key)}
              onBlur={() => setHovered(null)}
              className="w-full text-left rounded-lg px-1.5 py-0.5 transition-colors hover:bg-black/[0.03] dark:hover:bg-white/[0.04]"
            >
              <div className="flex items-center justify-between text-[12px] mb-1">
                <span
                  className="font-medium transition-colors"
                  style={{
                    color: isActive ? 'var(--bm-on-surface)' : 'var(--bm-on-surface-variant)',
                  }}
                >
                  {seg.label}
                </span>
                <span
                  className="tabular-nums font-medium"
                  style={{ color: 'var(--bm-on-surface)' }}
                >
                  {seg.count}
                </span>
              </div>
              <div
                className="h-1.5 w-full rounded-full overflow-hidden"
                style={{ backgroundColor: 'var(--bm-highest)' }}
              >
                <div
                  className="bm-bar-fill h-full w-full rounded-full"
                  style={{
                    transform: `scaleX(${scale})`,
                    backgroundColor: seg.color,
                    opacity: hovered !== null && !isActive ? 0.3 : 1,
                  }}
                />
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
});
