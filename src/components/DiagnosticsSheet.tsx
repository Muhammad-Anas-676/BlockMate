import { useCallback, useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { DeviceDiagnostics, DeviceRecommendation, MotionTier } from '../core/deviceDetector';
import { RealtimeDeviceInfo, fetchRealtimeDeviceInfo } from '../core/nativeBridge';
import { BottomSheet } from './BottomSheet';

interface DiagnosticsSheetProps {
  open: boolean;
  diagnostics: DeviceDiagnostics;
  focused: DeviceRecommendation | null;
  onClose: () => void;
}

function formatMbToGb(mb: number): string {
  return (mb / 1024).toFixed(1);
}

function formatPrivateDns(mode: string | null): string {
  if (!mode) return 'Not available';
  const m = mode.toLowerCase();
  if (m === 'off') return 'Off (Optimal)';
  if (m === 'opportunistic') return 'Automatic';
  if (m === 'hostname') return 'Custom Private DNS';
  return mode;
}

function formatTime(ts: number): string {
  return new Date(ts).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
}

function InfoRow({
  label,
  value,
  mono = false,
}: {
  label: string;
  value: string;
  mono?: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3">
      <span className="shrink-0" style={{ color: 'var(--bm-on-surface-variant)' }}>
        {label}
      </span>
      <span
        className={`font-medium text-right break-words ${mono ? 'tabular-nums' : ''}`}
        style={{ color: 'var(--bm-on-surface)' }}
      >
        {value}
      </span>
    </div>
  );
}

function MeterBar({ ratio }: { ratio: number }) {
  const clamped = Math.max(0, Math.min(1, ratio));
  return (
    <div
      className="h-1.5 w-full rounded-full overflow-hidden mt-1"
      style={{ backgroundColor: 'var(--bm-outline-variant)' }}
      aria-hidden="true"
    >
      <div
        className="h-full w-full origin-left rounded-full transition-transform duration-300"
        style={{
          backgroundColor: clamped > 0.85 ? 'var(--bm-error)' : 'var(--bm-primary)',
          transform: `scaleX(${clamped})`,
          willChange: 'transform',
        }}
      />
    </div>
  );
}

export function DiagnosticsSheet({
  open,
  diagnostics,
  focused,
  onClose,
}: DiagnosticsSheetProps) {
  const [info, setInfo] = useState<RealtimeDeviceInfo | null>(null);
  const [loading, setLoading] = useState(false);

  const refresh = useCallback(async () => {
    setLoading(true);
    try {
      const data = await fetchRealtimeDeviceInfo();
      setInfo(data);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    if (open && !focused) {
      void refresh();
    }
  }, [open, focused, refresh]);

  const ramUsedMb =
    info && info.totalRamMb !== null && info.availableRamMb !== null
      ? Math.max(0, info.totalRamMb - info.availableRamMb)
      : null;
  const ramRatio =
    info && info.totalRamMb && ramUsedMb !== null ? ramUsedMb / info.totalRamMb : null;

  const storageUsedGb =
    info && info.totalStorageGb !== null && info.freeStorageGb !== null
      ? Math.max(0, info.totalStorageGb - info.freeStorageGb)
      : null;
  const storageRatio =
    info && info.totalStorageGb && storageUsedGb !== null
      ? storageUsedGb / info.totalStorageGb
      : null;

  const deviceTitle =
    info && info.source === 'android-native'
      ? `${info.manufacturer} ${info.model}`.trim()
      : info?.model || diagnostics.platformLabel;

  return (
    <BottomSheet
      open={open}
      onClose={onClose}
      title={focused ? focused.title : 'Device Information'}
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
        <div className="space-y-3 text-[13.5px] max-h-[60vh] overflow-y-auto pr-0.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px]" style={{ color: 'var(--bm-on-surface-variant)' }}>
              {info
                ? `${info.source === 'android-native' ? 'Android Native' : 'Live Browser'} · Updated ${formatTime(info.updatedAt)}`
                : 'Reading device sensors…'}
            </span>
            <button
              type="button"
              onClick={() => void refresh()}
              disabled={loading}
              aria-label="Refresh device information"
              className="inline-flex items-center gap-1.5 px-3 h-8 rounded-full text-[12px] font-medium transition-opacity hover:opacity-85 disabled:opacity-50"
              style={{
                backgroundColor: 'var(--bm-highest)',
                color: 'var(--bm-on-surface)',
              }}
            >
              <RefreshCw size={13} className={loading ? 'animate-spin' : ''} aria-hidden="true" />
              Refresh
            </button>
          </div>

          {info && (
            <>
              <div
                className="rounded-2xl p-4 space-y-2"
                style={{ backgroundColor: 'var(--bm-highest)' }}
              >
                <div
                  className="text-[11px] font-semibold uppercase tracking-wider pb-0.5"
                  style={{ color: 'var(--bm-primary)' }}
                >
                  Device &amp; OS
                </div>
                <InfoRow label="Model" value={deviceTitle} />
                <InfoRow
                  label="OS"
                  value={`${info.osName} ${info.osVersion}${info.sdkInt ? ` (API ${info.sdkInt})` : ''}`}
                  mono
                />
                {info.securityPatch && (
                  <InfoRow label="Security patch" value={info.securityPatch} mono />
                )}
                {info.device && <InfoRow label="Device" value={info.device} />}
                <InfoRow label="Language" value={info.language} />
                <InfoRow label="Time zone" value={info.timezone} />
              </div>

              <div
                className="rounded-2xl p-4 space-y-2.5"
                style={{ backgroundColor: 'var(--bm-highest)' }}
              >
                <div
                  className="text-[11px] font-semibold uppercase tracking-wider pb-0.5"
                  style={{ color: 'var(--bm-primary)' }}
                >
                  Hardware
                </div>
                <InfoRow
                  label="CPU"
                  value={`${info.cpuCores} cores${info.cpuAbi ? ` · ${info.cpuAbi}` : ''}`}
                  mono
                />
                <div>
                  <InfoRow
                    label="RAM"
                    value={
                      info.totalRamMb !== null
                        ? ramUsedMb !== null
                          ? `${formatMbToGb(ramUsedMb)} / ${formatMbToGb(info.totalRamMb)} GB used`
                          : `${formatMbToGb(info.totalRamMb)} GB reported`
                        : 'Unavailable'
                    }
                    mono
                  />
                  {ramRatio !== null && <MeterBar ratio={ramRatio} />}
                </div>
                {info.totalStorageGb !== null && (
                  <div>
                    <InfoRow
                      label={info.source === 'android-native' ? 'Storage' : 'Browser quota'}
                      value={
                        info.freeStorageGb !== null
                          ? `${info.freeStorageGb.toFixed(1)} GB free of ${info.totalStorageGb.toFixed(1)} GB`
                          : `${info.totalStorageGb.toFixed(1)} GB`
                      }
                      mono
                    />
                    {storageRatio !== null && <MeterBar ratio={storageRatio} />}
                  </div>
                )}
              </div>

              <div
                className="rounded-2xl p-4 space-y-2"
                style={{ backgroundColor: 'var(--bm-highest)' }}
              >
                <div
                  className="text-[11px] font-semibold uppercase tracking-wider pb-0.5"
                  style={{ color: 'var(--bm-primary)' }}
                >
                  Display
                </div>
                <InfoRow
                  label="Resolution"
                  value={`${info.screenWidth} × ${info.screenHeight} px`}
                  mono
                />
                <InfoRow
                  label="Density"
                  value={info.densityDpi ? `${info.densityDpi} dpi` : `${info.pixelRatio}× DPR`}
                  mono
                />
                {info.refreshRateHz !== null && (
                  <InfoRow label="Refresh rate" value={`${info.refreshRateHz} Hz`} mono />
                )}
              </div>

              <div
                className="rounded-2xl p-4 space-y-2"
                style={{ backgroundColor: 'var(--bm-highest)' }}
              >
                <div
                  className="text-[11px] font-semibold uppercase tracking-wider pb-0.5"
                  style={{ color: 'var(--bm-primary)' }}
                >
                  Power &amp; Network
                </div>
                <InfoRow
                  label="Battery"
                  value={
                    info.batteryPercent !== null
                      ? `${info.batteryPercent}%${info.isCharging ? ' · Charging' : ''}`
                      : 'Unavailable'
                  }
                  mono
                />
                <InfoRow label="Network" value={info.networkType} />
                {info.source === 'android-native' && (
                  <>
                    <InfoRow label="Private DNS" value={formatPrivateDns(info.privateDnsMode)} />
                    <InfoRow
                      label="Battery mode"
                      value={
                        info.batteryUnrestricted === null
                          ? 'Unknown'
                          : info.batteryUnrestricted
                            ? 'Unrestricted'
                            : 'Optimized'
                      }
                    />
                  </>
                )}
              </div>
            </>
          )}

          <div
            className="rounded-2xl p-4 space-y-2"
            style={{ backgroundColor: 'var(--bm-highest)' }}
          >
            <div
              className="text-[11px] font-semibold uppercase tracking-wider pb-0.5"
              style={{ color: 'var(--bm-primary)' }}
            >
              BlockMate Engine
            </div>
            <InfoRow
              label="Motion tier"
              value={
                diagnostics.motionTier === MotionTier.LITE_MOTION ? 'Lite Motion' : 'Rich Motion'
              }
            />
            <InfoRow
              label="PIN iterations"
              value={`${diagnostics.recommendedPinIterations.toLocaleString()} PBKDF2`}
              mono
            />
            <InfoRow label="Reason" value={diagnostics.motionReason} />
          </div>
        </div>
      )}

      <div className="mt-5 flex justify-end">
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
