import { Ban, Globe, ShieldOff, Users, X } from 'lucide-react';
import { DeviceDiagnostics, DeviceRecommendation } from '../core/deviceDetector';
import { formatClock } from '../core/rules';
import { Settings } from '../data/settings';
import { Protection } from '../state/vpnEngine';
import { SectionCard, SwitchRow } from './Common';
import { HeroOrb } from './HeroOrb';
import { StatsRing } from './StatsRing';

interface HomeScreenProps {
  settings: Settings;
  protection: Protection;
  amoled: boolean;
  diagnostics: DeviceDiagnostics;
  onTurnOn: () => void;
  onTurnOff: () => void;
  onToggleRule: (
    key: 'blockOwn' | 'blockAdult' | 'blockAds' | 'blockSocial',
    value: boolean
  ) => void;
  onOpenRecommendation: (rec: DeviceRecommendation) => void;
  onDismissRecommendation: (id: string) => void;
  privateDnsActive?: boolean;
  onOpenPrivateDnsSettings?: () => void;
}

export function HomeScreen({
  settings,
  protection,
  amoled,
  diagnostics,
  onTurnOn,
  onTurnOff,
  onToggleRule,
  onOpenRecommendation,
  onDismissRecommendation,
  privateDnsActive = false,
  onOpenPrivateDnsSettings,
}: HomeScreenProps) {
  const on = protection === Protection.ON;
  const running = on || protection === Protection.STARTING;

  const statusText =
    protection === Protection.ON
      ? 'Protection is ON'
      : protection === Protection.STARTING
        ? 'Starting…'
        : protection === Protection.FAILED
          ? 'Could not start'
          : 'Protection is OFF';

  const activeRecs = diagnostics.recommendations.filter(
    (r) => !settings.dismissedRecommendations.includes(r.id)
  );
  const topRec = activeRecs[0] ?? null;

  return (
    <div className="flex flex-col gap-5">
      {/* Dismissible Smart Suggestion Card */}
      {topRec && (
        <div className="bm-stagger-1">
          <SectionCard amoled={amoled}>
            <div className="px-5 py-4 flex items-start justify-between gap-4">
              <div className="min-w-0 flex-1">
                <div
                  className="text-[12px] font-medium"
                  style={{ color: 'var(--bm-primary)' }}
                >
                  Device health · {activeRecs.length}{' '}
                  {activeRecs.length === 1 ? 'tip' : 'tips'}
                </div>
                <div
                  className="text-[15px] font-semibold mt-0.5 leading-snug"
                  style={{ color: 'var(--bm-on-surface)' }}
                >
                  {topRec.title}
                </div>
                <p
                  className="text-[13px] mt-1 leading-relaxed"
                  style={{ color: 'var(--bm-on-surface-variant)' }}
                >
                  {topRec.summary}
                </p>
                <button
                  type="button"
                  onClick={() => onOpenRecommendation(topRec)}
                  className="mt-2.5 text-[13px] font-semibold whitespace-nowrap hover:underline"
                  style={{ color: 'var(--bm-primary)' }}
                >
                  {topRec.actionLabel}
                </button>
              </div>
              <button
                type="button"
                aria-label="Dismiss tip"
                onClick={() => onDismissRecommendation(topRec.id)}
                className="w-9 h-9 rounded-full flex items-center justify-center shrink-0 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
                style={{ color: 'var(--bm-on-surface-variant)' }}
              >
                <X size={18} />
              </button>
            </div>
          </SectionCard>
        </div>
      )}

      {/* Flagship Hero Protection + Animated Donut Stats Split */}
      <div className="grid grid-cols-1 md:grid-cols-5 gap-5 items-stretch">
        <div className="bm-stagger-2 md:col-span-3 flex">
          <SectionCard amoled={amoled} className="flex flex-col justify-center">
            <div className="relative w-full p-7 md:p-8 flex flex-col items-center text-center">
              <HeroOrb protection={protection} />

              <h2
                key={statusText}
                className="bm-anim-digit mt-2 text-[26px] font-semibold tracking-tight leading-tight"
                style={{ color: 'var(--bm-on-surface)' }}
              >
                {statusText}
              </h2>

              <p
                className="mt-1.5 text-[13px]"
                style={{ color: 'var(--bm-on-surface-variant)' }}
              >
                DNS filter: {on ? 'On' : 'Off'} · App blocker:{' '}
                {settings.appBlockerOn ? 'On' : 'Off'}
              </p>

              {protection === Protection.FAILED && (
                <p className="mt-1.5 text-[14px]" style={{ color: 'var(--bm-error)' }}>
                  Turn off any other VPN and try again.
                </p>
              )}

              {privateDnsActive && (
                <div
                  className="mt-3 w-full max-w-sm rounded-2xl px-3.5 py-2.5 text-[12.5px] leading-snug text-left"
                  style={{
                    backgroundColor: 'var(--bm-error-container)',
                    color: 'var(--bm-on-error-container)',
                  }}
                >
                  <span className="font-semibold">Private DNS is ON.</span> Turn it Off in
                  Android Settings so blocked websites don&apos;t bypass BlockMate.
                  {onOpenPrivateDnsSettings && (
                    <button
                      type="button"
                      onClick={onOpenPrivateDnsSettings}
                      className="ml-1.5 font-semibold underline whitespace-nowrap"
                    >
                      Open settings
                    </button>
                  )}
                </div>
              )}

              {on && settings.scheduleOn && (
                <p
                  className="mt-1 text-[13px] tabular-nums"
                  style={{ color: 'var(--bm-on-surface-variant)' }}
                >
                  Schedule active · {formatClock(settings.scheduleStart)}–
                  {formatClock(settings.scheduleEnd)}
                </p>
              )}

              <button
                type="button"
                onClick={running ? onTurnOff : onTurnOn}
                className="bm-btn-primary mt-6 w-full max-w-xs min-h-[54px] rounded-full text-[15px] font-semibold whitespace-nowrap shrink-0"
                style={{
                  background: running
                    ? 'var(--bm-secondary-container)'
                    : 'linear-gradient(135deg, var(--bm-primary), color-mix(in srgb, var(--bm-tertiary) 42%, var(--bm-primary)))',
                  color: running
                    ? 'var(--bm-on-secondary-container)'
                    : 'var(--bm-on-primary)',
                  boxShadow: running
                    ? 'none'
                    : '0 10px 26px -10px color-mix(in srgb, var(--bm-primary) 65%, transparent)',
                }}
              >
                {running ? 'Turn OFF' : 'Turn ON'}
              </button>
            </div>
          </SectionCard>
        </div>

        <div className="bm-stagger-3 md:col-span-2 flex">
          <SectionCard amoled={amoled} className="p-6 flex flex-col justify-between">
            <StatsRing
              totalBlocked={settings.totalBlocked}
              stats={settings.statsByReason}
            />
          </SectionCard>
        </div>
      </div>

      {/* 2x2 Protection Rules Grid on Desktop */}
      <div className="bm-stagger-4">
        <SectionCard amoled={amoled}>
          <div className="grid grid-cols-1 sm:grid-cols-2">
            <div
              className="border-b sm:border-r"
              style={{ borderColor: 'color-mix(in srgb, var(--bm-outline-variant) 55%, transparent)' }}
            >
              <SwitchRow
                title="My website list"
                subtitle={`${settings.blockList.length} custom sites`}
                checked={settings.blockOwn}
                icon={<Globe size={19} />}
                onChange={(v) => onToggleRule('blockOwn', v)}
              />
            </div>
            <div
              className="border-b"
              style={{ borderColor: 'color-mix(in srgb, var(--bm-outline-variant) 55%, transparent)' }}
            >
              <SwitchRow
                title="Adult content"
                subtitle="Cloudflare family filter"
                checked={settings.blockAdult}
                icon={<ShieldOff size={19} />}
                onChange={(v) => onToggleRule('blockAdult', v)}
              />
            </div>
            <div
              className="border-b sm:border-b-0 sm:border-r"
              style={{ borderColor: 'color-mix(in srgb, var(--bm-outline-variant) 55%, transparent)' }}
            >
              <SwitchRow
                title="Ads and trackers"
                subtitle="Known ad domains"
                checked={settings.blockAds}
                icon={<Ban size={19} />}
                onChange={(v) => onToggleRule('blockAds', v)}
              />
            </div>
            <div>
              <SwitchRow
                title="Social media"
                subtitle="Facebook, Instagram, TikTok & more"
                checked={settings.blockSocial}
                icon={<Users size={19} />}
                onChange={(v) => onToggleRule('blockSocial', v)}
              />
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
