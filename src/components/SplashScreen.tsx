import { useEffect, useState } from 'react';
import { AppIcon } from './AppIcon';

interface SplashScreenProps {
  liteMotion?: boolean;
  onDone: () => void;
}

/**
 * 60fps compositor-only branded splash screen featuring the BlockMate shield icon.
 * Matches the native Android Cobalt-to-Ocean splash background for a seamless launch.
 */
export function SplashScreen({ liteMotion = false, onDone }: SplashScreenProps) {
  const [exiting, setExiting] = useState(false);

  useEffect(() => {
    const holdMs = liteMotion ? 320 : 880;
    const exitMs = liteMotion ? 160 : 320;
    const t1 = window.setTimeout(() => setExiting(true), holdMs);
    const t2 = window.setTimeout(onDone, holdMs + exitMs);
    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
    };
  }, [liteMotion, onDone]);

  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 z-[100] flex flex-col items-center justify-center transition-all duration-300 ease-out select-none"
      style={{
        background: 'linear-gradient(145deg, #1d4ed8 0%, #2563eb 48%, #0369a1 100%)',
        opacity: exiting ? 0 : 1,
        transform: exiting ? 'scale(1.04)' : 'scale(1)',
        pointerEvents: exiting ? 'none' : 'auto',
        willChange: 'opacity, transform',
      }}
    >
      {/* Subtle radial glow halo (zero runtime blur filter) */}
      <div
        className="bm-core-breathe absolute w-72 h-72 rounded-full pointer-events-none"
        style={{
          background: 'radial-gradient(circle, rgba(255,255,255,0.22) 0%, transparent 68%)',
        }}
      />

      <div className="relative z-10 flex flex-col items-center gap-4">
        <div
          className="rounded-[28px] p-3 shadow-2xl"
          style={{
            backgroundColor: 'rgba(255,255,255,0.14)',
            border: '1px solid rgba(255,255,255,0.24)',
          }}
        >
          <AppIcon size={84} />
        </div>

        <div className="text-center">
          <div className="bm-anim-digit text-[28px] font-bold tracking-tight text-white leading-tight">
            BlockMate
          </div>
          <div
            className="text-[13px] font-medium mt-1"
            style={{ color: 'rgba(255,255,255,0.78)' }}
          >
            Made by Anas
          </div>
        </div>
      </div>
    </div>
  );
}
