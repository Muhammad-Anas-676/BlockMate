import { memo } from 'react';
import { Loader2, ShieldAlert, ShieldCheck } from 'lucide-react';
import { Protection } from '../state/vpnEngine';

interface HeroOrbProps {
  protection: Protection;
}

/**
 * 60fps Motion-graphics protection orb centerpiece.
 * Uses pre-baked radial-gradient core glow (no blur filter recomputation),
 * CSS containment, and React.memo so unrelated UI updates never re-render it.
 */
export const HeroOrb = memo(function HeroOrb({ protection }: HeroOrbProps) {
  const on = protection === Protection.ON;
  const starting = protection === Protection.STARTING;
  const failed = protection === Protection.FAILED;

  const coreColor = failed
    ? 'var(--bm-error)'
    : on || starting
      ? 'var(--bm-primary)'
      : 'var(--bm-outline)';

  return (
    <div
      className="bm-gpu-isolate relative flex items-center justify-center w-40 h-40 select-none"
      aria-hidden="true"
    >
      {/* Pre-baked soft radial-gradient glow core (zero GPU blur filter cost) */}
      <div
        className={`absolute inset-0 rounded-full transition-opacity duration-500 ${
          on ? 'bm-core-breathe' : 'opacity-15'
        }`}
        style={{
          background: `radial-gradient(circle, color-mix(in srgb, ${coreColor} 46%, transparent) 0%, color-mix(in srgb, ${coreColor} 14%, transparent) 45%, transparent 72%)`,
        }}
      />

      {/* Expanding radar pulse waves when active */}
      {on && (
        <>
          <span
            className="bm-radar-ring absolute inset-5 rounded-full"
            style={{
              border: '1.5px solid color-mix(in srgb, var(--bm-primary) 65%, transparent)',
            }}
          />
          <span
            className="bm-radar-ring-delay absolute inset-5 rounded-full"
            style={{
              border: '1.5px solid color-mix(in srgb, var(--bm-tertiary) 55%, transparent)',
            }}
          />
        </>
      )}

      {/* Precision SVG orbital rings */}
      <svg viewBox="0 0 160 160" className="w-full h-full relative z-10 overflow-visible">
        <defs>
          <linearGradient id="bm-orb-grad" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="var(--bm-primary)" />
            <stop offset="100%" stopColor="var(--bm-tertiary)" />
          </linearGradient>
        </defs>

        <circle
          cx="80"
          cy="80"
          r="70"
          fill="none"
          stroke="var(--bm-outline-variant)"
          strokeWidth="1"
          opacity={on ? 0.55 : 0.35}
        />

        <g className={starting ? 'bm-orbit-cw-fast' : on ? 'bm-orbit-cw' : ''}>
          <circle
            cx="80"
            cy="80"
            r="70"
            fill="none"
            stroke={on || starting ? 'url(#bm-orb-grad)' : 'var(--bm-outline-variant)'}
            strokeWidth={on || starting ? '2.5' : '1.5'}
            strokeLinecap="round"
            strokeDasharray={on ? '56 36 18 36 74 36' : starting ? '90 130' : '24 18'}
            opacity={on ? 0.95 : starting ? 1 : 0.45}
          />
          {on && (
            <>
              <circle cx="80" cy="10" r="3.5" fill="var(--bm-primary)" />
              <circle cx="150" cy="80" r="2.5" fill="var(--bm-tertiary)" />
            </>
          )}
        </g>

        <g className={on ? 'bm-orbit-ccw' : ''}>
          <circle
            cx="80"
            cy="80"
            r="56"
            fill="none"
            stroke={on ? 'var(--bm-primary)' : 'var(--bm-outline-variant)'}
            strokeWidth="1.2"
            strokeDasharray="4 10"
            opacity={on ? 0.5 : 0.28}
          />
        </g>
      </svg>

      {/* Center shield medallion */}
      <div
        className={`absolute z-20 w-[86px] h-[86px] rounded-[26px] flex items-center justify-center transition-colors duration-300 ${
          on ? 'bm-float' : ''
        }`}
        style={{
          background: failed
            ? 'var(--bm-error-container)'
            : on
              ? 'linear-gradient(135deg, var(--bm-primary), color-mix(in srgb, var(--bm-tertiary) 58%, var(--bm-primary)))'
              : 'var(--bm-highest)',
          color: failed
            ? 'var(--bm-on-error-container)'
            : on
              ? 'var(--bm-on-primary)'
              : 'var(--bm-on-surface-variant)',
          boxShadow: on
            ? '0 14px 28px -8px color-mix(in srgb, var(--bm-primary) 52%, transparent)'
            : '0 6px 14px -8px rgba(0,0,0,0.16)',
          border: on
            ? '1px solid rgba(255,255,255,0.28)'
            : '1px solid var(--bm-outline-variant)',
        }}
      >
        {starting ? (
          <Loader2 size={40} strokeWidth={2} className="bm-orbit-cw-fast" />
        ) : on ? (
          <ShieldCheck size={42} strokeWidth={1.9} />
        ) : (
          <ShieldAlert size={40} strokeWidth={1.75} />
        )}
      </div>
    </div>
  );
});
