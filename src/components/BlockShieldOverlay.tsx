import { ShieldBan } from 'lucide-react';
import { AppEntry } from '../core/appCatalog';

interface BlockShieldOverlayProps {
  app: AppEntry | null;
  reasonText: string;
  onDismiss: () => void;
}

/**
 * Full-screen cinematic animated Block Shield corresponding to BlockMate's Block Shield Activity.
 */
export function BlockShieldOverlay({
  app,
  reasonText,
  onDismiss,
}: BlockShieldOverlayProps) {
  if (!app) return null;

  return (
    <div
      className="bm-backdrop-in fixed inset-0 z-50 flex flex-col items-center justify-center p-6 text-center"
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="block-shield-title"
      style={{
        backgroundColor: 'color-mix(in srgb, var(--bm-surface) 97%, transparent)',
        color: 'var(--bm-on-surface)',
      }}
    >
      <div className="bm-anim-shield flex flex-col items-center max-w-sm w-full">
        <div className="relative flex items-center justify-center w-40 h-40 mb-5">
          <div
            aria-hidden="true"
            className="bm-core-breathe absolute inset-0 rounded-full"
            style={{
              background:
                'radial-gradient(circle, color-mix(in srgb, var(--bm-primary) 45%, transparent) 0%, transparent 68%)',
            }}
          />
          <span
            aria-hidden="true"
            className="bm-radar-ring absolute inset-4 rounded-full"
            style={{ border: '1.5px solid var(--bm-primary)' }}
          />
          <span
            aria-hidden="true"
            className="bm-radar-ring-delay absolute inset-4 rounded-full"
            style={{ border: '1.5px solid var(--bm-tertiary)' }}
          />

          <svg
            viewBox="0 0 160 160"
            className="w-full h-full absolute inset-0"
            aria-hidden="true"
          >
            <g className="bm-orbit-cw">
              <circle
                cx="80"
                cy="80"
                r="68"
                fill="none"
                stroke="var(--bm-primary)"
                strokeWidth="2"
                strokeLinecap="round"
                strokeDasharray="48 44 16 44"
                opacity="0.7"
              />
            </g>
            <g className="bm-orbit-ccw">
              <circle
                cx="80"
                cy="80"
                r="55"
                fill="none"
                stroke="var(--bm-outline-variant)"
                strokeWidth="1.2"
                strokeDasharray="4 10"
              />
            </g>
          </svg>

          <div
            className="relative z-10 w-24 h-24 rounded-[28px] flex items-center justify-center"
            style={{
              background:
                'linear-gradient(135deg, var(--bm-primary), color-mix(in srgb, var(--bm-tertiary) 55%, var(--bm-primary)))',
              color: 'var(--bm-on-primary)',
              boxShadow:
                '0 18px 40px -10px color-mix(in srgb, var(--bm-primary) 60%, transparent)',
            }}
          >
            <ShieldBan size={46} strokeWidth={1.85} />
          </div>
        </div>

        <h1
          id="block-shield-title"
          className="text-[28px] font-semibold tracking-tight leading-tight"
        >
          {app.label} is blocked
        </h1>

        <p
          className="mt-2 text-[13px] font-mono break-all"
          style={{ color: 'var(--bm-on-surface-variant)' }}
        >
          {app.packageName}
        </p>

        <p
          className="mt-4 text-[15px] leading-relaxed"
          style={{ color: 'var(--bm-on-surface-variant)' }}
        >
          {reasonText}
        </p>

        <button
          type="button"
          onClick={onDismiss}
          className="bm-btn-primary mt-8 w-full min-h-[54px] rounded-full text-[15px] font-semibold whitespace-nowrap"
          style={{
            background:
              'linear-gradient(135deg, var(--bm-primary), color-mix(in srgb, var(--bm-tertiary) 45%, var(--bm-primary)))',
            color: 'var(--bm-on-primary)',
            boxShadow:
              '0 10px 26px -10px color-mix(in srgb, var(--bm-primary) 65%, transparent)',
          }}
        >
          Back to BlockMate
        </button>
      </div>
    </div>
  );
}
