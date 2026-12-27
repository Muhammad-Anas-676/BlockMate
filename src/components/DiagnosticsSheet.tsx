import { DeviceDiagnostics, DeviceRecommendation, MotionTier } from '../core/deviceDetector';
import { BottomSheet } from './BottomSheet';

interface DiagnosticsSheetProps {
  open: boolean;
  diagnostics: DeviceDiagnostics;
  focused: DeviceRecommendation | null;
  onClose: () => void;
}

export function DiagnosticsSheet({
  open,
  diagnostics,
  focused,
  onClose,
}: DiagnosticsSheetProps) {
  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={focused ? focused.title : 'Device Diagnostics'}
    >
      {focused?.kind === 'restricted-settings' ? (
        <div className="space-y-3 text-[14px] leading-relaxed">
          <p style={{ color: 'var(--bm-on-surface-variant)' }}>
            Android 13+ blocks sideloaded apps from enabling Accessibility until you
            allow restricted settings:
          </p>
          <ol className="space-y-2.5 pl-5 list-decimal" style={{ color: 'var(--bm-on-surface)' }}>
            <li>Open <strong>App Info</strong> for BlockMate in system Settings.</li>
            <li>Tap the <strong>three-dot menu (⋮)</strong> in the top-right corner.</li>
            <li>Select <strong>Allow restricted settings</strong>, then return to enable App Blocker.</li>
          </ol>
        </div>
      ) : focused?.kind === 'private-dns' ? (
        <div className="space-y-3 text-[14px] leading-relaxed">
          <p style={{ color: 'var(--bm-on-surface-variant)' }}>
            When Android Private DNS (Android 9+) or browser Secure DNS is active, DNS
            requests bypass local filtering completely.
          </p>
          <ol className="space-y-2 pl-5 list-decimal" style={{ color: 'var(--bm-on-surface)' }}>
            <li>Open <strong>Settings → Network &amp; internet → Private DNS</strong> and choose <strong>Off</strong>.</li>
            <li>In Chrome/Firefox, disable <strong>Use secure DNS</strong> inside Privacy &amp; security settings.</li>
          </ol>
        </div>
      ) : focused ? (
        <p className="text-[14px] leading-relaxed" style={{ color: 'var(--bm-on-surface-variant)' }}>
          {focused.summary}
        </p>
      ) : (
        <div className="space-y-3 text-[14px]">
          <div
            className="rounded-2xl p-4 space-y-2"
            style={{ backgroundColor: 'var(--bm-highest)' }}
          >
            <div className="flex justify-between gap-2">
              <span style={{ color: 'var(--bm-on-surface-variant)' }}>Profile</span>
              <span className="font-medium text-right">{diagnostics.platformLabel}</span>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: 'var(--bm-on-surface-variant)' }}>Motion tier</span>
              <span className="font-medium">
                {diagnostics.motionTier === MotionTier.LITE_MOTION
                  ? 'Lite Motion'
                  : 'Rich Motion'}
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: 'var(--bm-on-surface-variant)' }}>PIN iterations</span>
              <span className="font-medium tabular-nums">
                {diagnostics.recommendedPinIterations.toLocaleString()} PBKDF2
              </span>
            </div>
            <div className="flex justify-between gap-2">
              <span style={{ color: 'var(--bm-on-surface-variant)' }}>Reason</span>
              <span className="text-right" style={{ color: 'var(--bm-on-surface-variant)' }}>
                {diagnostics.motionReason}
              </span>
            </div>
          </div>
          <p className="text-[13px] leading-relaxed" style={{ color: 'var(--bm-on-surface-variant)' }}>
            BlockMate automatically adapts animation complexity and PBKDF2 hashing
            cost to keep older phones responsive without weakening security.
          </p>
        </div>
      )}

      <div className="mt-6 flex justify-end">
        <button
          type="button"
          onClick={onClose}
          className="px-6 h-11 rounded-full text-[14px] font-medium whitespace-nowrap"
          style={{
            backgroundColor: 'var(--bm-primary)',
            color: 'var(--bm-on-primary)',
          }}
        >
          Got it
        </button>
      </div>
    </BottomSheet>
  );
}
