import { useEffect, useState } from 'react';
import { verifyPinHash } from '../core/pinHasher';
import { Settings } from '../data/settings';

export interface GuardRequest {
  action: () => void;
}

interface GuardDialogProps {
  request: GuardRequest | null;
  settings: Settings;
  onUpdateSettings: (updater: (prev: Settings) => Settings) => void;
  onClose: () => void;
}

export function GuardDialog({
  request,
  settings,
  onUpdateSettings,
  onClose,
}: GuardDialogProps) {
  const [unlocked, setUnlocked] = useState(false);
  const [pin, setPin] = useState('');
  const [error, setError] = useState('');
  const [checking, setChecking] = useState(false);
  const [left, setLeft] = useState(0);

  useEffect(() => {
    if (!request) return;
    setUnlocked(settings.pinHash.length === 0);
    setPin('');
    setError('');
    setChecking(false);
    setLeft(settings.delaySeconds);
  }, [request, settings.pinHash, settings.delaySeconds]);

  useEffect(() => {
    if (!request || !unlocked || left <= 0) return;
    const id = window.setInterval(() => {
      setLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [request, unlocked, left]);

  if (!request) return null;

  const checkPin = async () => {
    const wait = Math.floor((settings.pinLockedUntil - Date.now()) / 1000);
    if (wait > 0 && wait <= 60) {
      setError(`Too many tries. Wait ${wait}s`);
      return;
    }
    setChecking(true);
    const ok = await verifyPinHash(pin, settings.pinHash);
    setChecking(false);
    setPin('');
    if (ok) {
      onUpdateSettings((prev) => ({ ...prev, pinFailures: 0 }));
      setUnlocked(true);
    } else {
      setError('Wrong PIN');
      onUpdateSettings((prev) => {
        const failures = prev.pinFailures + 1;
        return {
          ...prev,
          pinFailures: failures,
          pinLockedUntil:
            failures % 5 === 0 ? Date.now() + 30_000 : prev.pinLockedUntil,
        };
      });
    }
  };

  const confirmEnabled = unlocked ? left === 0 : pin.length >= 4 && !checking;

  const handleConfirm = () => {
    if (unlocked) {
      const action = request.action;
      onClose();
      action();
    } else {
      void checkPin();
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50"
      role="dialog"
      aria-modal="true"
      aria-labelledby="guard-dialog-title"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        className="w-full max-w-sm rounded-3xl p-6 shadow-xl"
        style={{
          backgroundColor: 'var(--bm-high)',
          color: 'var(--bm-on-surface)',
        }}
      >
        <h2 id="guard-dialog-title" className="text-[22px] font-medium leading-tight">
          {unlocked ? 'Please confirm' : 'Enter PIN'}
        </h2>

        <div className="mt-4">
          {!unlocked ? (
            <div>
              <label
                htmlFor="guard-pin-input"
                className="block text-[12px] font-medium mb-1.5"
                style={{ color: error ? 'var(--bm-error)' : 'var(--bm-on-surface-variant)' }}
              >
                PIN
              </label>
              <input
                id="guard-pin-input"
                type="password"
                inputMode="numeric"
                autoComplete="off"
                autoFocus
                value={pin}
                onChange={(e) => {
                  const cleaned = e.target.value.replace(/\D/g, '').slice(0, 8);
                  setPin(cleaned);
                  setError('');
                }}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' && confirmEnabled) {
                    void checkPin();
                  }
                }}
                className="w-full h-12 rounded-xl px-4 text-[16px] tracking-widest outline-none transition-colors tabular-nums"
                style={{
                  backgroundColor: 'transparent',
                  color: 'var(--bm-on-surface)',
                  border: error
                    ? '2px solid var(--bm-error)'
                    : '1px solid var(--bm-outline)',
                }}
              />
              {error && (
                <p className="mt-1.5 text-[12px]" style={{ color: 'var(--bm-error)' }}>
                  {error}
                </p>
              )}
            </div>
          ) : left > 0 ? (
            <p
              className="text-[14px] leading-relaxed tabular-nums"
              style={{ color: 'var(--bm-on-surface-variant)' }}
            >
              Wait {left}s before this change. You can still cancel.
            </p>
          ) : (
            <p
              className="text-[14px] leading-relaxed"
              style={{ color: 'var(--bm-on-surface-variant)' }}
            >
              This will make protection weaker. Continue?
            </p>
          )}
        </div>

        <div className="mt-6 flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 h-10 rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
            style={{ color: 'var(--bm-primary)' }}
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={!confirmEnabled}
            onClick={handleConfirm}
            className="px-4 h-10 rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 transition-opacity disabled:opacity-40 hover:bg-black/5 dark:hover:bg-white/5"
            style={{ color: 'var(--bm-primary)' }}
          >
            {unlocked ? 'Continue' : checking ? 'Checking…' : 'Unlock'}
          </button>
        </div>
      </div>
    </div>
  );
}
