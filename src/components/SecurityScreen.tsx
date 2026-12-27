import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  KeyRound,
  Lock,
  LockKeyhole,
  RotateCcw,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { DeviceDiagnostics } from '../core/deviceDetector';
import { createPinHash } from '../core/pinHasher';
import { Settings } from '../data/settings';
import { FilterChip, SectionCard } from './Common';
import { DelayPicker, formatDelay } from './DelayPicker';
import { PinKeypad } from './PinKeypad';

interface SecurityScreenProps {
  settings: Settings;
  amoled: boolean;
  diagnostics: DeviceDiagnostics;
  onUpdateSettings: (updater: (prev: Settings) => Settings) => void;
  onGuard: (action: () => void) => void;
  onMessage: (text: string) => void;
}

const ATTEMPT_OPTIONS: Array<[number, string]> = [
  [0, 'Off'],
  [3, '3 tries'],
  [5, '5 tries'],
  [10, '10 tries'],
];

const LOCKOUT_OPTIONS: Array<[number, string]> = [
  [0, 'Immediately'],
  [30, '30s'],
  [60, '1 min'],
  [300, '5 min'],
  [900, '15 min'],
];

const COMMON_PINS = new Set(['0000', '1111', '1234', '4321', '1212', '2580', '000000', '123456', '654321']);

function analyzePinStrength(pin: string): {
  level: 'weak' | 'fair' | 'strong';
  label: string;
  fraction: number;
  color: string;
} {
  const allSame = pin.length > 0 && /^(\d)\1+$/.test(pin);
  let ascending = pin.length >= 4;
  let descending = pin.length >= 4;
  for (let i = 1; i < pin.length; i++) {
    const diff = Number(pin[i]) - Number(pin[i - 1]);
    if (diff !== 1) ascending = false;
    if (diff !== -1) descending = false;
  }
  const unique = new Set(pin.split('')).size;

  if (allSame || ascending || descending || COMMON_PINS.has(pin) || unique <= 1) {
    return {
      level: 'weak',
      label: 'Easy to guess — mix up the digits',
      fraction: 0.34,
      color: 'var(--bm-error)',
    };
  }
  if (pin.length >= 6 && unique >= 4) {
    return {
      level: 'strong',
      label: 'Strong PIN',
      fraction: 1,
      color: 'var(--bm-primary)',
    };
  }
  return {
    level: 'fair',
    label: pin.length >= 6 ? 'Good PIN' : 'Good — 6 digits is even stronger',
    fraction: 0.68,
    color: 'var(--bm-tertiary)',
  };
}

export function SecurityScreen({
  settings,
  amoled,
  diagnostics,
  onUpdateSettings,
  onGuard,
  onMessage,
}: SecurityScreenProps) {
  const hasPin = settings.pinHash.length > 0;
  const [editingPin, setEditingPin] = useState(!hasPin);
  const [pinLen, setPinLen] = useState<4 | 6>(settings.pinLength);
  const [step, setStep] = useState<1 | 2>(1);
  const [first, setFirst] = useState('');
  const [second, setSecond] = useState('');
  const [error, setError] = useState('');
  const [saving, setSaving] = useState(false);
  const [lockSecondsLeft, setLockSecondsLeft] = useState(0);

  useEffect(() => {
    const tick = () => {
      const rem = Math.max(0, Math.ceil((settings.pinLockedUntil - Date.now()) / 1000));
      setLockSecondsLeft(rem);
    };
    tick();
    if (settings.pinLockedUntil <= Date.now()) return;
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [settings.pinLockedUntil]);

  useEffect(() => {
    if (!hasPin) setEditingPin(true);
  }, [hasPin]);

  const securityScore = useMemo(() => {
    let score = 0;
    if (hasPin) score += 50;
    if (hasPin && settings.pinLength === 6) score += 10;
    if (settings.delaySeconds >= 30) score += 20;
    else if (settings.delaySeconds > 0) score += 10;
    if (settings.pinMaxAttempts > 0) score += 20;
    return Math.min(100, score);
  }, [hasPin, settings.pinLength, settings.delaySeconds, settings.pinMaxAttempts]);

  const scoreMeta = useMemo(() => {
    if (securityScore >= 85) {
      return { title: 'Strong protection', color: 'var(--bm-primary)', icon: ShieldCheck };
    }
    if (securityScore >= 50) {
      return { title: 'Standard protection', color: 'var(--bm-tertiary)', icon: LockKeyhole };
    }
    return { title: 'Needs PIN protection', color: 'var(--bm-error)', icon: ShieldAlert };
  }, [securityScore]);

  const ScoreIcon = scoreMeta.icon;
  const strength = step === 1 && first.length >= 4 ? analyzePinStrength(first) : null;

  const resetWizard = () => {
    setStep(1);
    setFirst('');
    setSecond('');
    setError('');
  };

  const handleLengthChange = (nextLen: 4 | 6) => {
    if (nextLen === pinLen) return;
    setPinLen(nextLen);
    resetWizard();
  };

  const handleSavePin = async () => {
    if (step === 1) {
      if (first.length !== pinLen) {
        setError(`Enter all ${pinLen} digits`);
        return;
      }
      setError('');
      setStep(2);
      return;
    }

    if (second !== first) {
      setError('PINs do not match. Try again.');
      setSecond('');
      return;
    }

    setSaving(true);
    try {
      const hash = await createPinHash(first, diagnostics.recommendedPinIterations);
      onUpdateSettings((prev) => ({
        ...prev,
        pinHash: hash,
        pinLength: pinLen,
        pinFailures: 0,
        pinLockedUntil: 0,
      }));
      setEditingPin(false);
      resetWizard();
      onMessage(hasPin ? 'PIN updated' : `${pinLen}-digit PIN enabled`);
    } finally {
      setSaving(false);
    }
  };

  const handleDelayChange = (seconds: number) => {
    if (seconds === settings.delaySeconds) return;
    if (seconds > settings.delaySeconds) {
      onUpdateSettings((prev) => ({ ...prev, delaySeconds: seconds }));
      onMessage(`Wait delay set to ${formatDelay(seconds)}`);
    } else {
      onGuard(() => {
        onUpdateSettings((prev) => ({ ...prev, delaySeconds: seconds }));
        onMessage(`Wait delay set to ${formatDelay(seconds)}`);
      });
    }
  };

  const handleAttemptsChange = (tries: number) => {
    if (tries === settings.pinMaxAttempts) return;
    const isWeakening =
      settings.pinMaxAttempts > 0 && (tries === 0 || tries > settings.pinMaxAttempts);
    const apply = () => onUpdateSettings((prev) => ({ ...prev, pinMaxAttempts: tries }));
    if (isWeakening && hasPin) onGuard(apply);
    else apply();
  };

  const handleLockoutChange = (seconds: number) => {
    if (seconds === settings.pinLockoutSeconds) return;
    const isWeakening = seconds < settings.pinLockoutSeconds;
    const apply = () => onUpdateSettings((prev) => ({ ...prev, pinLockoutSeconds: seconds }));
    if (isWeakening && hasPin) onGuard(apply);
    else apply();
  };

  const currentVal = step === 1 ? first : second;
  const canProceed = step === 1 ? first.length === pinLen : second.length === pinLen && !saving;

  return (
    <div className="flex flex-col gap-4">
      {/* 1. Security Status Hero */}
      <div className="bm-stagger-1">
        <SectionCard amoled={amoled}>
          <div className="p-5 relative overflow-hidden">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-16 -right-14 w-44 h-44 rounded-full"
              style={{
                background: `radial-gradient(circle, ${scoreMeta.color} 0%, transparent 70%)`,
                opacity: amoled ? 0.16 : 0.14,
              }}
            />
            <div className="relative z-10 flex items-start gap-3.5">
              <div
                className="w-12 h-12 rounded-2xl flex items-center justify-center shrink-0"
                style={{
                  backgroundColor: 'var(--bm-secondary-container)',
                  color: scoreMeta.color,
                }}
              >
                <ScoreIcon size={24} strokeWidth={2.2} aria-hidden="true" />
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <h2
                    className="text-[17px] font-semibold tracking-tight"
                    style={{ color: 'var(--bm-on-surface)' }}
                  >
                    {scoreMeta.title}
                  </h2>
                  <span
                    className="text-[13px] font-semibold tabular-nums shrink-0"
                    style={{ color: scoreMeta.color }}
                  >
                    {securityScore}%
                  </span>
                </div>
                <p
                  className="text-[13px] mt-0.5 leading-relaxed"
                  style={{ color: 'var(--bm-on-surface-variant)' }}
                >
                  {hasPin ? `${settings.pinLength}-digit PIN` : 'No PIN'} · Wait:{' '}
                  {formatDelay(settings.delaySeconds)} ·{' '}
                  {settings.pinMaxAttempts > 0
                    ? `Locks after ${settings.pinMaxAttempts} tries`
                    : 'Auto-lock off'}
                </p>
              </div>
            </div>

            <div
              className="mt-4 h-2 w-full rounded-full overflow-hidden"
              style={{ backgroundColor: 'var(--bm-highest)' }}
            >
              <div
                className="bm-bar-fill h-full w-full rounded-full"
                style={{
                  backgroundColor: scoreMeta.color,
                  transform: `scaleX(${Math.max(0.06, securityScore / 100)})`,
                }}
              />
            </div>
          </div>
        </SectionCard>
      </div>

      {/* 2. Inline PIN Setup / Manage Card (no popup overlay) */}
      <div className="bm-stagger-2">
        <SectionCard amoled={amoled}>
          {editingPin ? (
            <div className="p-5">
              <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
                <div>
                  <h3
                    className="text-[16px] font-semibold"
                    style={{ color: 'var(--bm-on-surface)' }}
                  >
                    {step === 1
                      ? hasPin
                        ? 'Create new PIN'
                        : 'Set up your PIN'
                      : 'Confirm your PIN'}
                  </h3>
                  <p
                    className="text-[12.5px] mt-0.5"
                    style={{ color: 'var(--bm-on-surface-variant)' }}
                  >
                    Step {step} of 2 · Stored securely as a salted hash on this device
                  </p>
                </div>

                {/* 4-digit vs 6-digit selector */}
                <div
                  role="group"
                  aria-label="PIN length"
                  className="inline-flex p-1 rounded-xl gap-1"
                  style={{ backgroundColor: 'var(--bm-highest)' }}
                >
                  {([4, 6] as const).map((len) => {
                    const active = pinLen === len;
                    return (
                      <button
                        key={len}
                        type="button"
                        aria-pressed={active}
                        onClick={() => handleLengthChange(len)}
                        className="bm-press px-3 h-8 rounded-lg text-[12.5px] font-medium transition-colors"
                        style={{
                          backgroundColor: active ? 'var(--bm-primary)' : 'transparent',
                          color: active ? 'var(--bm-on-primary)' : 'var(--bm-on-surface-variant)',
                        }}
                      >
                        {len} digits
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step progress indicator */}
              <div className="flex gap-1.5 mb-5" aria-hidden="true">
                <div
                  className="h-1 flex-1 rounded-full transition-colors duration-200"
                  style={{ backgroundColor: 'var(--bm-primary)' }}
                />
                <div
                  className="h-1 flex-1 rounded-full transition-colors duration-200"
                  style={{
                    backgroundColor: step === 2 ? 'var(--bm-primary)' : 'var(--bm-highest)',
                  }}
                />
              </div>

              <PinKeypad
                value={currentVal}
                targetLength={pinLen}
                disabled={saving}
                error={error}
                onChange={(next) => {
                  setError('');
                  if (step === 1) setFirst(next);
                  else setSecond(next);
                }}
                onSubmit={() => {
                  if (canProceed) void handleSavePin();
                }}
              />

              {/* Live PIN strength hint on Step 1 */}
              <div className="mt-4 min-h-[34px] max-w-[270px] mx-auto">
                {strength ? (
                  <div>
                    <div
                      className="h-1.5 w-full rounded-full overflow-hidden"
                      style={{ backgroundColor: 'var(--bm-highest)' }}
                    >
                      <div
                        className="bm-bar-fill h-full w-full rounded-full"
                        style={{
                          backgroundColor: strength.color,
                          transform: `scaleX(${strength.fraction})`,
                        }}
                      />
                    </div>
                    <p
                      className="mt-1.5 text-[12px] text-center font-medium"
                      style={{ color: strength.color }}
                    >
                      {strength.label}
                    </p>
                  </div>
                ) : (
                  <p
                    className="text-[12px] text-center"
                    style={{ color: 'var(--bm-on-surface-variant)' }}
                  >
                    {step === 1
                      ? `Choose ${pinLen} digits you will remember.`
                      : 'Re-enter the same PIN to confirm.'}
                  </p>
                )}
              </div>

              <div className="mt-5 flex items-center justify-center gap-2.5">
                {step === 2 ? (
                  <button
                    type="button"
                    onClick={() => {
                      setStep(1);
                      setSecond('');
                      setError('');
                    }}
                    className="bm-press px-5 h-11 rounded-full text-[14px] font-medium"
                    style={{
                      backgroundColor: 'var(--bm-highest)',
                      color: 'var(--bm-on-surface)',
                    }}
                  >
                    Start over
                  </button>
                ) : hasPin ? (
                  <button
                    type="button"
                    onClick={() => {
                      setEditingPin(false);
                      resetWizard();
                    }}
                    className="bm-press px-5 h-11 rounded-full text-[14px] font-medium"
                    style={{
                      backgroundColor: 'var(--bm-highest)',
                      color: 'var(--bm-on-surface)',
                    }}
                  >
                    Cancel
                  </button>
                ) : null}

                <button
                  type="button"
                  disabled={!canProceed}
                  onClick={() => void handleSavePin()}
                  className="bm-btn-primary px-7 h-11 rounded-full text-[14px] font-medium disabled:opacity-40"
                  style={{
                    backgroundColor: 'var(--bm-primary)',
                    color: 'var(--bm-on-primary)',
                  }}
                >
                  {step === 1 ? 'Continue' : saving ? 'Securing…' : 'Save PIN'}
                </button>
              </div>
            </div>
          ) : (
            <div className="p-5">
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-start gap-3 min-w-0">
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{
                      backgroundColor: 'var(--bm-primary-container)',
                      color: 'var(--bm-on-primary-container)',
                    }}
                  >
                    <CheckCircle2 size={20} aria-hidden="true" />
                  </div>
                  <div className="min-w-0">
                    <h3
                      className="text-[16px] font-semibold"
                      style={{ color: 'var(--bm-on-surface)' }}
                    >
                      PIN lock is active
                    </h3>
                    <p
                      className="text-[13px] mt-0.5"
                      style={{ color: 'var(--bm-on-surface-variant)' }}
                    >
                      {settings.pinLength}-digit PIN protects turning off blocking, edits, and
                      security changes.
                    </p>
                  </div>
                </div>
              </div>

              {lockSecondsLeft > 0 && (
                <div
                  className="mt-4 px-3.5 py-2.5 rounded-2xl text-[13px] font-medium"
                  style={{
                    backgroundColor: 'var(--bm-error-container)',
                    color: 'var(--bm-on-error-container)',
                  }}
                >
                  Temporary lockout active · try again in {formatDelay(lockSecondsLeft)}
                </div>
              )}

              {settings.pinFailures > 0 && lockSecondsLeft === 0 && (
                <div
                  className="mt-4 px-3.5 py-2.5 rounded-2xl flex items-center justify-between gap-2 text-[13px]"
                  style={{
                    backgroundColor: 'var(--bm-low)',
                    color: 'var(--bm-on-surface-variant)',
                  }}
                >
                  <span>{settings.pinFailures} failed attempt(s) recorded</span>
                  <button
                    type="button"
                    onClick={() =>
                      onGuard(() =>
                        onUpdateSettings((prev) => ({
                          ...prev,
                          pinFailures: 0,
                          pinLockedUntil: 0,
                        }))
                      )
                    }
                    className="bm-press inline-flex items-center gap-1 font-medium"
                    style={{ color: 'var(--bm-primary)' }}
                  >
                    <RotateCcw size={13} aria-hidden="true" />
                    Reset
                  </button>
                </div>
              )}

              <div className="mt-4 flex flex-wrap gap-2.5">
                <button
                  type="button"
                  onClick={() =>
                    onGuard(() => {
                      setPinLen(settings.pinLength);
                      resetWizard();
                      setEditingPin(true);
                    })
                  }
                  className="bm-btn-primary inline-flex items-center gap-2 px-5 h-11 rounded-full text-[14px] font-medium"
                  style={{
                    backgroundColor: 'var(--bm-primary)',
                    color: 'var(--bm-on-primary)',
                  }}
                >
                  <KeyRound size={16} aria-hidden="true" />
                  Change PIN
                </button>
                <button
                  type="button"
                  onClick={() =>
                    onGuard(() => {
                      onUpdateSettings((prev) => ({
                        ...prev,
                        pinHash: '',
                        pinFailures: 0,
                        pinLockedUntil: 0,
                      }));
                      onMessage('PIN removed');
                    })
                  }
                  className="bm-press inline-flex items-center gap-2 px-5 h-11 rounded-full text-[14px] font-medium"
                  style={{
                    backgroundColor: 'var(--bm-error-container)',
                    color: 'var(--bm-on-error-container)',
                  }}
                >
                  <Trash2 size={16} aria-hidden="true" />
                  Remove PIN
                </button>
              </div>
            </div>
          )}
        </SectionCard>
      </div>

      {/* 3. Wait before turning off (with Custom option) */}
      <div className="bm-stagger-3">
        <SectionCard amoled={amoled}>
          <div className="p-4">
            <div className="mb-3">
              <h3
                className="text-[15.5px] font-semibold"
                style={{ color: 'var(--bm-on-surface)' }}
              >
                Wait before turning off
              </h3>
              <p
                className="text-[13px] mt-0.5"
                style={{ color: 'var(--bm-on-surface-variant)' }}
              >
                Adds a cooling-off countdown before disabling protection or weakening rules.
              </p>
            </div>
            <DelayPicker value={settings.delaySeconds} onChange={handleDelayChange} />
          </div>
        </SectionCard>
      </div>

      {/* 4. Brute-force protection & local encryption info */}
      <div className="bm-stagger-4">
        <SectionCard amoled={amoled}>
          <div className="p-4 flex flex-col gap-4">
            <div>
              <h3
                className="text-[15.5px] font-semibold"
                style={{ color: 'var(--bm-on-surface)' }}
              >
                Auto-lock after failed attempts
              </h3>
              <p
                className="text-[13px] mt-0.5 mb-3"
                style={{ color: 'var(--bm-on-surface-variant)' }}
              >
                Temporarily locks the PIN keypad after repeated wrong guesses.
              </p>
              <div className="flex flex-wrap gap-2">
                {ATTEMPT_OPTIONS.map(([tries, label]) => (
                  <FilterChip
                    key={tries}
                    label={label}
                    selected={settings.pinMaxAttempts === tries}
                    onClick={() => handleAttemptsChange(tries)}
                  />
                ))}
              </div>
            </div>

            {settings.pinMaxAttempts > 0 && (
              <div
                className="pt-3.5"
                style={{
                  borderTop:
                    '1px solid color-mix(in srgb, var(--bm-outline-variant) 45%, transparent)',
                }}
              >
                <div
                  className="text-[14px] font-medium mb-2"
                  style={{ color: 'var(--bm-on-surface)' }}
                >
                  Lockout duration
                </div>
                <div className="flex flex-wrap gap-2">
                  {LOCKOUT_OPTIONS.map(([seconds, label]) => (
                    <FilterChip
                      key={seconds}
                      label={label}
                      selected={settings.pinLockoutSeconds === seconds}
                      onClick={() => handleLockoutChange(seconds)}
                    />
                  ))}
                </div>
              </div>
            )}

            <div
              className="pt-3.5 flex items-start gap-3"
              style={{
                borderTop:
                  '1px solid color-mix(in srgb, var(--bm-outline-variant) 45%, transparent)',
              }}
            >
              <Lock
                size={16}
                className="mt-0.5 shrink-0"
                style={{ color: 'var(--bm-primary)' }}
                aria-hidden="true"
              />
              <div className="text-[12.5px] leading-relaxed" style={{ color: 'var(--bm-on-surface-variant)' }}>
                <span className="font-medium" style={{ color: 'var(--bm-on-surface)' }}>
                  Local-only PBKDF2-SHA256 hashing.
                </span>{' '}
                Your PIN is protected with a random 128-bit salt and{' '}
                {diagnostics.recommendedPinIterations.toLocaleString()} device-tuned iterations,
                never stored as plain text or uploaded anywhere. If forgotten, clearing app data
                resets it.
              </div>
            </div>
          </div>
        </SectionCard>
      </div>
    </div>
  );
}
