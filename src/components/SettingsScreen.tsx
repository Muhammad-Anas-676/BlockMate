import { useState } from 'react';
import { Check, ChevronDown, ChevronRight, LockKeyhole } from 'lucide-react';
import { DeviceDiagnostics, MotionTier } from '../core/deviceDetector';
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
import { BottomSheet } from './BottomSheet';
import { SectionCard, SwitchRow } from './Common';
import { DelayPicker, formatDelay } from './DelayPicker';

interface SettingsScreenProps {
  settings: Settings;
  amoled: boolean;
  diagnostics: DeviceDiagnostics;
  onUpdateSettings: (updater: (prev: Settings) => Settings) => void;
  onGuard: (action: () => void) => void;
  onOpenSecurity: () => void;
  onOpenDiagnostics: () => void;
  onOpenAbout: () => void;
  onMessage: (text: string) => void;
}

export function SettingsScreen({
  settings,
  amoled,
  diagnostics,
  onUpdateSettings,
  onGuard,
  onOpenSecurity,
  onOpenDiagnostics,
  onOpenAbout,
  onMessage,
}: SettingsScreenProps) {
  const [pickingStart, setPickingStart] = useState<boolean | null>(null);
  const [accentsOpen, setAccentsOpen] = useState(false);

  const save = (updater: (prev: Settings) => Settings) => onUpdateSettings(updater);
  const guarded = (updater: (prev: Settings) => Settings) => onGuard(() => save(updater));

  return (
    <div className="flex flex-col gap-4">
      <div className="bm-stagger-1">
        <SectionCard amoled={amoled}>
        <div className="p-4">
          <h3
            className="text-[16px] font-medium"
            style={{ color: 'var(--bm-on-surface)' }}
          >
            Theme
          </h3>
          <div className="mt-3 grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {THEME_MODES.map((mode) => {
              const selected = settings.mode === mode;
              const isLight = mode === 'LIGHT';
              const isAmoled = mode === 'AMOLED';
              const isSystem = mode === 'SYSTEM';
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={selected}
                  onClick={() => save((prev) => ({ ...prev, mode }))}
                  className="p-2.5 rounded-2xl text-left transition-all duration-200 active:scale-[0.97]"
                  style={{
                    backgroundColor: selected
                      ? 'var(--bm-secondary-container)'
                      : 'var(--bm-highest)',
                    border: selected
                      ? '2px solid var(--bm-primary)'
                      : '2px solid transparent',
                  }}
                >
                  <div
                    className="h-12 w-full rounded-xl overflow-hidden flex border mb-2"
                    style={{
                      borderColor: 'rgba(128,128,128,0.22)',
                      background: isSystem
                        ? 'linear-gradient(125deg, #f8fafc 50%, #0f172a 50%)'
                        : isLight
                          ? '#f8fafc'
                          : isAmoled
                            ? '#000000'
                            : '#12151c',
                    }}
                    aria-hidden="true"
                  >
                    <div className="w-full h-full p-2 flex flex-col justify-between">
                      <span
                        className="h-2 w-8 rounded-full"
                        style={{
                          backgroundColor: hexOf(ACCENT_MAP[settings.accent].seed),
                        }}
                      />
                      <span
                        className="h-1.5 w-12 rounded-full opacity-40"
                        style={{
                          backgroundColor: isLight ? '#334155' : '#e2e8f0',
                        }}
                      />
                    </div>
                  </div>
                  <div
                    className="text-[12.5px] font-medium flex items-center justify-between gap-1 whitespace-nowrap"
                    style={{
                      color: selected
                        ? 'var(--bm-on-secondary-container)'
                        : 'var(--bm-on-surface)',
                    }}
                  >
                    <span>{THEME_MODE_LABELS[mode]}</span>
                    {selected && <Check size={14} strokeWidth={2.6} />}
                  </div>
                </button>
              );
            })}
          </div>

          <div
            className="mt-5 pt-4"
            style={{
              borderTop:
                '1px solid color-mix(in srgb, var(--bm-outline-variant) 45%, transparent)',
            }}
          >
            <button
              type="button"
              aria-expanded={accentsOpen}
              aria-controls="bm-accent-picker"
              onClick={() => setAccentsOpen((v) => !v)}
              className="bm-press w-full flex items-center justify-between gap-3 py-1.5 rounded-xl text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5 -mx-1.5 px-1.5"
            >
              <div className="min-w-0">
                <div
                  className="text-[15.5px] font-medium"
                  style={{ color: 'var(--bm-on-surface)' }}
                >
                  Accent color
                </div>
                <div
                  className="text-[13px] mt-0.5"
                  style={{ color: 'var(--bm-on-surface-variant)' }}
                >
                  {ACCENT_MAP[settings.accent].label}
                </div>
              </div>

              <div className="flex items-center gap-2.5 shrink-0">
                <span
                  aria-hidden="true"
                  className="w-6 h-6 rounded-full transition-transform duration-200"
                  style={{
                    backgroundColor: hexOf(ACCENT_MAP[settings.accent].seed),
                    border: '2px solid var(--bm-lowest)',
                    boxShadow: `0 0 0 1.5px ${hexOf(ACCENT_MAP[settings.accent].seed)}88`,
                  }}
                />
                <span
                  className="w-8 h-8 rounded-full flex items-center justify-center transition-colors"
                  style={{
                    backgroundColor: accentsOpen
                      ? 'var(--bm-secondary-container)'
                      : 'var(--bm-highest)',
                    color: accentsOpen
                      ? 'var(--bm-on-secondary-container)'
                      : 'var(--bm-on-surface-variant)',
                  }}
                >
                  <ChevronDown
                    size={18}
                    aria-hidden="true"
                    className="transition-transform duration-250"
                    style={{
                      transform: accentsOpen ? 'rotate(180deg)' : 'rotate(0deg)',
                      transitionTimingFunction: 'var(--bm-ease-spring)',
                    }}
                  />
                </span>
              </div>
            </button>

            <div
              id="bm-accent-picker"
              className="grid transition-[grid-template-rows,opacity] duration-250 ease-out"
              style={{
                gridTemplateRows: accentsOpen ? '1fr' : '0fr',
                opacity: accentsOpen ? 1 : 0,
              }}
            >
              <div className="overflow-hidden">
                <div
                  role="radiogroup"
                  aria-label="Accent colors"
                  className="pt-3.5 pb-1 grid grid-cols-5 gap-2 max-w-sm"
                >
                  {ACCENTS.map((accent) => {
                    const selected = settings.accent === accent.id;
                    const useWhite =
                      contrast(0xffffff, accent.seed) >= contrast(0x000000, accent.seed);
                    return (
                      <button
                        key={accent.id}
                        type="button"
                        role="radio"
                        tabIndex={accentsOpen ? 0 : -1}
                        aria-checked={selected}
                        aria-label={accent.label}
                        title={accent.label}
                        onClick={() => save((prev) => ({ ...prev, accent: accent.id }))}
                        className="h-[52px] flex items-center justify-center rounded-2xl transition-transform duration-150 hover:scale-105 active:scale-95"
                      >
                        <span
                          className="w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200"
                          style={{
                            backgroundColor: hexOf(accent.seed),
                            border: selected
                              ? '2.5px solid var(--bm-on-surface)'
                              : '1px solid rgba(128,128,128,0.3)',
                            boxShadow: selected
                              ? `0 0 0 4px ${hexOf(accent.seed)}30, 0 8px 18px -6px ${hexOf(accent.seed)}88`
                              : 'inset 0 1px 0 rgba(255,255,255,0.22)',
                            transform: selected ? 'scale(1.08)' : 'scale(1)',
                          }}
                        >
                          {selected && (
                            <Check
                              size={17}
                              strokeWidth={2.8}
                              color={useWhite ? '#ffffff' : '#000000'}
                              aria-hidden="true"
                            />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
        </SectionCard>
      </div>

      <div className="bm-stagger-2">
        <SectionCard amoled={amoled}>
        <button
          type="button"
          onClick={onOpenSecurity}
          className="bm-press w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5 min-h-[68px]"
        >
          <div className="flex items-center gap-3 min-w-0">
            <span
              className="w-9 h-9 rounded-xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: settings.pinHash
                  ? 'var(--bm-primary-container)'
                  : 'var(--bm-highest)',
                color: settings.pinHash
                  ? 'var(--bm-on-primary-container)'
                  : 'var(--bm-on-surface-variant)',
              }}
            >
              <LockKeyhole size={18} aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div
                className="text-[15px] font-medium"
                style={{ color: 'var(--bm-on-surface)' }}
              >
                PIN &amp; security
              </div>
              <div
                className="text-[13px] mt-0.5 truncate"
                style={{ color: 'var(--bm-on-surface-variant)' }}
              >
                {settings.pinHash
                  ? `On · ${settings.pinLength}-digit PIN · Auto-lock ${
                      settings.pinMaxAttempts > 0
                        ? `after ${settings.pinMaxAttempts} tries`
                        : 'off'
                    }`
                  : 'Off · Tap to set up PIN & protection'}
              </div>
            </div>
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <span
              className="text-[13.5px] font-medium"
              style={{ color: 'var(--bm-primary)' }}
            >
              {settings.pinHash ? 'Manage' : 'Set PIN'}
            </span>
            <ChevronRight size={18} style={{ color: 'var(--bm-on-surface-variant)' }} />
          </div>
        </button>

        <div
          className="px-4 pb-4 pt-3"
          style={{
            borderTop:
              '1px solid color-mix(in srgb, var(--bm-outline-variant) 40%, transparent)',
          }}
        >
          <div
            className="text-[14px] font-medium mb-2.5"
            style={{ color: 'var(--bm-on-surface)' }}
          >
            Wait before turning off
          </div>
          <DelayPicker
            value={settings.delaySeconds}
            onChange={(seconds) => {
              if (seconds === settings.delaySeconds) return;
              if (seconds > settings.delaySeconds) {
                save((prev) => ({ ...prev, delaySeconds: seconds }));
                onMessage(`Wait delay set to ${formatDelay(seconds)}`);
              } else {
                guarded((prev) => ({ ...prev, delaySeconds: seconds }));
              }
            }}
          />
        </div>
        </SectionCard>
      </div>

      <div className="bm-stagger-3">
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
      </div>

      <div className="bm-stagger-4">
        <SectionCard amoled={amoled}>
        <SwitchRow
          title="Auto ON at start"
          subtitle="Starts protection automatically when opened"
          checked={settings.autoStart}
          onChange={(on) => {
            if (on) save((prev) => ({ ...prev, autoStart: true }));
            else guarded((prev) => ({ ...prev, autoStart: false }));
          }}
        />
        <button
          type="button"
          onClick={onOpenDiagnostics}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5 min-h-[60px]"
        >
          <div className="min-w-0">
            <div
              className="text-[15px] font-medium"
              style={{ color: 'var(--bm-on-surface)' }}
            >
              Device diagnostics
            </div>
            <div
              className="text-[13px] mt-0.5"
              style={{ color: 'var(--bm-on-surface-variant)' }}
            >
              {diagnostics.motionTier === MotionTier.LITE_MOTION
                ? 'Lite motion'
                : 'Rich motion'}{' '}
              · {diagnostics.recommendedPinIterations.toLocaleString()} PBKDF2 iterations
            </div>
          </div>
          <ChevronRight size={18} style={{ color: 'var(--bm-on-surface-variant)' }} />
        </button>

        <button
          type="button"
          onClick={onOpenAbout}
          className="w-full px-4 py-3.5 flex items-center justify-between gap-4 text-left transition-colors hover:bg-black/5 dark:hover:bg-white/5 min-h-[60px]"
        >
          <div className="min-w-0">
            <div
              className="text-[15px] font-medium"
              style={{ color: 'var(--bm-on-surface)' }}
            >
              About, privacy &amp; licenses
            </div>
            <div
              className="text-[13px] mt-0.5"
              style={{ color: 'var(--bm-on-surface-variant)' }}
            >
              BlockMate 1.0 · Made by Anas
            </div>
          </div>
          <ChevronRight size={18} style={{ color: 'var(--bm-on-surface-variant)' }} />
        </button>
      </SectionCard>
      </div>

      {pickingStart !== null && (
        <TimeSheet
          title={pickingStart ? 'Start time' : 'End time'}
          minutes={pickingStart ? settings.scheduleStart : settings.scheduleEnd}
          onClose={() => setPickingStart(null)}
          onSave={(value) => {
            const field = pickingStart ? 'scheduleStart' : 'scheduleEnd';
            setPickingStart(null);
            guarded((prev) => ({ ...prev, [field]: value }));
          }}
        />
      )}
    </div>
  );
}

interface TimeSheetProps {
  title: string;
  minutes: number;
  onClose: () => void;
  onSave: (minutes: number) => void;
}

function TimeSheet({ title, minutes, onClose, onSave }: TimeSheetProps) {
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
    <BottomSheet open={true} onClose={onClose} title={title}>
      <input
        type="time"
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="w-full h-14 rounded-2xl px-4 text-[24px] tabular-nums outline-none"
        style={{
          backgroundColor: 'var(--bm-highest)',
          color: 'var(--bm-on-surface)',
          border: '1px solid var(--bm-outline)',
        }}
      />
      <div className="mt-6 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-5 h-11 rounded-full text-[14px] font-medium hover:bg-black/5 dark:hover:bg-white/5"
          style={{ color: 'var(--bm-primary)' }}
        >
          Cancel
        </button>
        <button
          type="button"
          onClick={submit}
          className="px-6 h-11 rounded-full text-[14px] font-medium"
          style={{
            backgroundColor: 'var(--bm-primary)',
            color: 'var(--bm-on-primary)',
          }}
        >
          Save
        </button>
      </div>
    </BottomSheet>
  );
}
