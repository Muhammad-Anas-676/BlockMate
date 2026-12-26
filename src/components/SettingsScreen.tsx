import { useState } from 'react';
import { Check } from 'lucide-react';
import { createPinHash, isValidPin } from '../core/pinHasher';
import { formatClock } from '../core/rules';
import { Settings } from '../data/settings';
import {
  ACCENTS,
  ACCENT_MAP,
  THEME_MODES,
  THEME_MODE_LABELS,
  contrast,
  hexOf,
} from '../theme/tonal';
import { FilterChip, SectionCard, SwitchRow } from './Common';

interface SettingsScreenProps {
  settings: Settings;
  amoled: boolean;
  onUpdateSettings: (updater: (prev: Settings) => Settings) => void;
  onGuard: (action: () => void) => void;
  onMessage: (text: string) => void;
}

const DELAY_OPTIONS: Array<[number, string]> = [
  [0, 'None'],
  [30, '30s'],
  [60, '1 min'],
  [300, '5 min'],
];

export function SettingsScreen({
  settings,
  amoled,
  onUpdateSettings,
  onGuard,
  onMessage,
}: SettingsScreenProps) {
  const [pickingStart, setPickingStart] = useState<boolean | null>(null);
  const [settingPin, setSettingPin] = useState(false);

  const save = (updater: (prev: Settings) => Settings) => onUpdateSettings(updater);
  const guarded = (updater: (prev: Settings) => Settings) => onGuard(() => save(updater));

  return (
    <div className="flex flex-col gap-4">
      <SectionCard amoled={amoled}>
        <div className="p-4">
          <h3
            className="text-[16px] font-medium"
            style={{ color: 'var(--bm-on-surface)' }}
          >
            Theme
          </h3>
          <div className="mt-2.5 flex flex-wrap gap-2">
            {THEME_MODES.map((mode) => (
              <FilterChip
                key={mode}
                label={THEME_MODE_LABELS[mode]}
                selected={settings.mode === mode}
                onClick={() => save((prev) => ({ ...prev, mode }))}
              />
            ))}
          </div>

          <h3
            className="mt-5 text-[16px] font-medium"
            style={{ color: 'var(--bm-on-surface)' }}
          >
            Accent color
          </h3>
          <div className="mt-2 grid grid-cols-5 gap-1 max-w-sm">
            {ACCENTS.map((accent) => {
              const selected = settings.accent === accent.id;
              const useWhite =
                contrast(0xffffff, accent.seed) >= contrast(0x000000, accent.seed);
              return (
                <button
                  key={accent.id}
                  type="button"
                  role="radio"
                  aria-checked={selected}
                  aria-label={accent.label}
                  onClick={() => save((prev) => ({ ...prev, accent: accent.id }))}
                  className="h-[52px] flex items-center justify-center rounded-xl transition-transform active:scale-95"
                >
                  <span
                    className="w-10 h-10 rounded-full flex items-center justify-center"
                    style={{
                      backgroundColor: hexOf(accent.seed),
                      border: selected
                        ? '3px solid var(--bm-on-surface)'
                        : '1px solid var(--bm-outline)',
                    }}
                  >
                    {selected && (
                      <Check
                        size={18}
                        strokeWidth={2.5}
                        color={useWhite ? '#ffffff' : '#000000'}
                        aria-hidden="true"
                      />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
          <p
            className="mt-1 text-[13px]"
            style={{ color: 'var(--bm-on-surface-variant)' }}
          >
            {ACCENT_MAP[settings.accent].label}
          </p>
        </div>
      </SectionCard>

      <SectionCard amoled={amoled}>
        <div className="px-4 pt-3.5 pb-2 flex items-center justify-between gap-4 min-h-[64px]">
          <div className="min-w-0">
            <div
              className="text-[15px] font-medium"
              style={{ color: 'var(--bm-on-surface)' }}
            >
              PIN lock
            </div>
            <div
              className="text-[13px] mt-0.5"
              style={{ color: 'var(--bm-on-surface-variant)' }}
            >
              {settings.pinHash
                ? 'On'
                : 'Off. Anyone can turn protection off.'}
            </div>
          </div>
          {settings.pinHash ? (
            <button
              type="button"
              onClick={() => guarded((prev) => ({ ...prev, pinHash: '' }))}
              className="px-3 h-10 rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
              style={{ color: 'var(--bm-primary)' }}
            >
              Remove
            </button>
          ) : (
            <button
              type="button"
              onClick={() => setSettingPin(true)}
              className="px-3 h-10 rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
              style={{ color: 'var(--bm-primary)' }}
            >
              Set PIN
            </button>
          )}
        </div>

        <div className="px-4 pb-4 pt-2">
          <div
            className="text-[14px] mb-2"
            style={{ color: 'var(--bm-on-surface)' }}
          >
            Wait before turning off
          </div>
          <div className="flex flex-wrap gap-2">
            {DELAY_OPTIONS.map(([seconds, label]) => (
              <FilterChip
                key={seconds}
                label={label}
                selected={settings.delaySeconds === seconds}
                onClick={() => {
                  if (seconds > settings.delaySeconds) {
                    save((prev) => ({ ...prev, delaySeconds: seconds }));
                  } else if (seconds < settings.delaySeconds) {
                    guarded((prev) => ({ ...prev, delaySeconds: seconds }));
                  }
                }}
              />
            ))}
          </div>
        </div>
      </SectionCard>

      <SectionCard amoled={amoled}>
        <SwitchRow
          title="Schedule"
          subtitle="Block only between two times"
          checked={settings.scheduleOn}
          onChange={(on) => guarded((prev) => ({ ...prev, scheduleOn: on }))}
        />
        {settings.scheduleOn && (
          <div className="px-4 pb-4 flex flex-col sm:flex-row gap-2">
            <button
              type="button"
              onClick={() => setPickingStart(true)}
              className="flex-1 h-11 rounded-full text-[14px] font-medium tabular-nums whitespace-nowrap shrink-0 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
              style={{
                border: '1px solid var(--bm-outline)',
                color: 'var(--bm-primary)',
              }}
            >
              Start: {formatClock(settings.scheduleStart)}
            </button>
            <button
              type="button"
              onClick={() => setPickingStart(false)}
              className="flex-1 h-11 rounded-full text-[14px] font-medium tabular-nums whitespace-nowrap shrink-0 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
              style={{
                border: '1px solid var(--bm-outline)',
                color: 'var(--bm-primary)',
              }}
            >
              End: {formatClock(settings.scheduleEnd)}
            </button>
          </div>
        )}
      </SectionCard>

      <SectionCard amoled={amoled}>
        <SwitchRow
          title="Auto ON at phone start"
          subtitle="Starts protection after a restart"
          checked={settings.autoStart}
          onChange={(on) => {
            if (on) save((prev) => ({ ...prev, autoStart: true }));
            else guarded((prev) => ({ ...prev, autoStart: false }));
          }}
        />
        <div className="px-4 pb-4 pt-2 flex items-center justify-between gap-4 min-h-[60px]">
          <div className="min-w-0">
            <div
              className="text-[15px] font-medium"
              style={{ color: 'var(--bm-on-surface)' }}
            >
              Keep it running
            </div>
            <div
              className="text-[13px] mt-0.5 leading-snug"
              style={{ color: 'var(--bm-on-surface-variant)' }}
            >
              In VPN settings, set BlockMate to Always-on. Also turn battery
              optimization off for it.
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onMessage('System VPN settings are only available in the Android app')
            }
            className="px-3 h-10 rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
            style={{ color: 'var(--bm-primary)' }}
          >
            Open
          </button>
        </div>
      </SectionCard>

      {pickingStart !== null && (
        <TimeDialog
          title={pickingStart ? 'Start time' : 'End time'}
          minutes={pickingStart ? settings.scheduleStart : settings.scheduleEnd}
          onDismiss={() => setPickingStart(null)}
          onSave={(value) => {
            const field = pickingStart ? 'scheduleStart' : 'scheduleEnd';
            setPickingStart(null);
            guarded((prev) => ({ ...prev, [field]: value }));
          }}
        />
      )}

      {settingPin && (
        <NewPinDialog
          onDismiss={() => setSettingPin(false)}
          onSave={async (pin) => {
            setSettingPin(false);
            const hash = await createPinHash(pin);
            save((prev) => ({ ...prev, pinHash: hash, pinFailures: 0 }));
            onMessage('PIN saved');
          }}
        />
      )}
    </div>
  );
}

interface TimeDialogProps {
  title: string;
  minutes: number;
  onDismiss: () => void;
  onSave: (minutes: number) => void;
}

function TimeDialog({ title, minutes, onDismiss, onSave }: TimeDialogProps) {
  const [value, setValue] = useState(formatClock(minutes));

  const submit = () => {
    const [hStr, mStr] = value.split(':');
    const h = Number(hStr);
    const m = Number(mStr);
    if (Number.isFinite(h) && Number.isFinite(m) && h >= 0 && h < 24 && m >= 0 && m < 60) {
      onSave(h * 60 + m);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss();
      }}
    >
      <div
        className="w-full max-w-xs rounded-3xl p-6 shadow-xl"
        style={{ backgroundColor: 'var(--bm-high)', color: 'var(--bm-on-surface)' }}
      >
        <h2 className="text-[20px] font-medium">{title}</h2>
        <div className="mt-4">
          <input
            type="time"
            value={value}
            onChange={(e) => setValue(e.target.value)}
            className="w-full h-14 rounded-xl px-4 text-[22px] tabular-nums outline-none"
            style={{
              backgroundColor: 'var(--bm-highest)',
              color: 'var(--bm-on-surface)',
              border: '1px solid var(--bm-outline)',
            }}
          />
        </div>
        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="px-4 h-10 rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 hover:bg-black/5 dark:hover:bg-white/5"
            style={{ color: 'var(--bm-primary)' }}
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={submit}
            className="px-4 h-10 rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 hover:bg-black/5 dark:hover:bg-white/5"
            style={{ color: 'var(--bm-primary)' }}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}

interface NewPinDialogProps {
  onDismiss: () => void;
  onSave: (pin: string) => void;
}

function NewPinDialog({ onDismiss, onSave }: NewPinDialogProps) {
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const valid = isValidPin(first) && first === second;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onDismiss();
      }}
    >
      <div
        className="w-full max-w-sm rounded-3xl p-6 shadow-xl"
        style={{ backgroundColor: 'var(--bm-high)', color: 'var(--bm-on-surface)' }}
      >
        <h2 className="text-[22px] font-medium">New PIN</h2>
        <p
          className="mt-2 text-[14px] leading-relaxed"
          style={{ color: 'var(--bm-on-surface-variant)' }}
        >
          4 to 8 digits. If you forget it, clear the app data to reset.
        </p>

        <div className="mt-4 flex flex-col gap-3">
          <div>
            <label
              htmlFor="new-pin-first"
              className="block text-[12px] font-medium mb-1"
              style={{ color: 'var(--bm-on-surface-variant)' }}
            >
              PIN
            </label>
            <input
              id="new-pin-first"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              autoFocus
              value={first}
              onChange={(e) => setFirst(e.target.value.replace(/\D/g, '').slice(0, 8))}
              className="w-full h-12 rounded-xl px-4 text-[16px] tracking-widest tabular-nums outline-none"
              style={{
                backgroundColor: 'transparent',
                color: 'var(--bm-on-surface)',
                border: '1px solid var(--bm-outline)',
              }}
            />
          </div>
          <div>
            <label
              htmlFor="new-pin-second"
              className="block text-[12px] font-medium mb-1"
              style={{ color: 'var(--bm-on-surface-variant)' }}
            >
              Repeat PIN
            </label>
            <input
              id="new-pin-second"
              type="password"
              inputMode="numeric"
              autoComplete="off"
              value={second}
              onChange={(e) => setSecond(e.target.value.replace(/\D/g, '').slice(0, 8))}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && valid) onSave(first);
              }}
              className="w-full h-12 rounded-xl px-4 text-[16px] tracking-widest tabular-nums outline-none"
              style={{
                backgroundColor: 'transparent',
                color: 'var(--bm-on-surface)',
                border: '1px solid var(--bm-outline)',
              }}
            />
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onDismiss}
            className="px-4 h-10 rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 hover:bg-black/5 dark:hover:bg-white/5"
            style={{ color: 'var(--bm-primary)' }}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!valid}
            onClick={() => onSave(first)}
            className="px-4 h-10 rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 disabled:opacity-40 hover:bg-black/5 dark:hover:bg-white/5"
            style={{ color: 'var(--bm-primary)' }}
          >
            Save
          </button>
        </div>
      </div>
    </div>
  );
}
