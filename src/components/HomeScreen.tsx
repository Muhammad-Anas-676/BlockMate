import { ShieldAlert, ShieldCheck } from 'lucide-react';
import { formatClock } from '../core/rules';
import { Settings } from '../data/settings';
import { Protection } from '../state/vpnEngine';
import { SectionCard, SwitchRow } from './Common';

interface HomeScreenProps {
  settings: Settings;
  protection: Protection;
  amoled: boolean;
  onTurnOn: () => void;
  onTurnOff: () => void;
  onToggleRule: (
    key: 'blockOwn' | 'blockAdult' | 'blockAds' | 'blockSocial',
    value: boolean
  ) => void;
}

export function HomeScreen({
  settings,
  protection,
  amoled,
  onTurnOn,
  onTurnOff,
  onToggleRule,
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

  return (
    <div className="flex flex-col gap-4">
      <div className="grid grid-cols-1 md:grid-cols-5 gap-4 items-stretch">
        <SectionCard amoled={amoled} className="md:col-span-3 flex flex-col justify-center">
          <div className="w-full p-6 flex flex-col items-center text-center">
            {on ? (
              <ShieldCheck
                size={72}
                strokeWidth={1.75}
                style={{ color: 'var(--bm-primary)' }}
                aria-hidden="true"
              />
            ) : (
              <ShieldAlert
                size={72}
                strokeWidth={1.75}
                style={{ color: 'var(--bm-on-surface-variant)' }}
                aria-hidden="true"
              />
            )}
            <h2
              className="mt-2 text-[24px] font-medium leading-tight"
              style={{ color: 'var(--bm-on-surface)' }}
            >
              {statusText}
            </h2>
            {protection === Protection.FAILED && (
              <p className="mt-1 text-[14px]" style={{ color: 'var(--bm-error)' }}>
                Turn off any other VPN and try again.
              </p>
            )}
            {on && settings.scheduleOn && (
              <p
                className="mt-1 text-[14px] tabular-nums"
                style={{ color: 'var(--bm-on-surface-variant)' }}
              >
                Blocks only {formatClock(settings.scheduleStart)} to{' '}
                {formatClock(settings.scheduleEnd)}
              </p>
            )}
            <button
              type="button"
              onClick={running ? onTurnOff : onTurnOn}
              className="mt-4 w-full min-h-[56px] rounded-full text-[15px] font-medium whitespace-nowrap shrink-0 transition-opacity hover:opacity-90 active:scale-[0.99]"
              style={{
                backgroundColor: running
                  ? 'var(--bm-secondary-container)'
                  : 'var(--bm-primary)',
                color: running
                  ? 'var(--bm-on-secondary-container)'
                  : 'var(--bm-on-primary)',
              }}
            >
              {running ? 'Turn OFF' : 'Turn ON'}
            </button>
          </div>
        </SectionCard>

        <SectionCard amoled={amoled} className="md:col-span-2 flex flex-col justify-center">
          <div className="p-5 md:p-6">
            <div
              className="text-[40px] leading-none font-normal tabular-nums"
              style={{ color: 'var(--bm-on-surface)' }}
            >
              {settings.totalBlocked}
            </div>
            <div
              className="mt-2 text-[14px]"
              style={{ color: 'var(--bm-on-surface-variant)' }}
            >
              lookups blocked in total
            </div>
          </div>
        </SectionCard>
      </div>

      <SectionCard amoled={amoled}>
        <div className="divide-y" style={{ borderColor: 'var(--bm-outline-variant)' }}>
          <SwitchRow
            title="My website list"
            subtitle={`${settings.blockList.length} sites`}
            checked={settings.blockOwn}
            onChange={(v) => onToggleRule('blockOwn', v)}
          />
          <SwitchRow
            title="Adult content"
            subtitle="Cloudflare family filter"
            checked={settings.blockAdult}
            onChange={(v) => onToggleRule('blockAdult', v)}
          />
          <SwitchRow
            title="Ads and trackers"
            subtitle="Known ad domains"
            checked={settings.blockAds}
            onChange={(v) => onToggleRule('blockAds', v)}
          />
          <SwitchRow
            title="Social media"
            subtitle="Facebook, Instagram, TikTok and more"
            checked={settings.blockSocial}
            onChange={(v) => onToggleRule('blockSocial', v)}
          />
        </div>
      </SectionCard>
    </div>
  );
}
