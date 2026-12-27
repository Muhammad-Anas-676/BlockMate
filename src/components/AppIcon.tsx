import { memo, useState } from 'react';
import { ShieldCheck } from 'lucide-react';

interface AppIconProps {
  size?: number;
  className?: string;
}

/**
 * BlockMate app icon badge using the bundled /icon.png asset with a
 * graceful ShieldCheck fallback so it never renders a broken image frame.
 */
export const AppIcon = memo(function AppIcon({ size = 32, className = '' }: AppIconProps) {
  const [failed, setFailed] = useState(false);

  return (
    <span
      className={`bm-icon-pop inline-flex items-center justify-center rounded-xl overflow-hidden shrink-0 select-none ${className}`}
      style={{
        width: size,
        height: size,
        background:
          'linear-gradient(135deg, var(--bm-primary), color-mix(in srgb, var(--bm-tertiary) 52%, var(--bm-primary)))',
        color: 'var(--bm-on-primary)',
        boxShadow:
          '0 6px 14px -6px color-mix(in srgb, var(--bm-primary) 55%, transparent)',
      }}
      aria-hidden="true"
    >
      {failed ? (
        <ShieldCheck size={Math.round(size * 0.58)} strokeWidth={2.2} />
      ) : (
        <img
          src="/icon.png"
          alt=""
          width={size}
          height={size}
          decoding="async"
          referrerPolicy="no-referrer"
          onError={() => setFailed(true)}
          className="w-full h-full object-cover"
        />
      )}
    </span>
  );
});
