import { useEffect, useState } from 'react';
import { verifyPinHash } from '../core/pinHasher';
import { Settings } from '../data/settings';
import { BottomSheet } from './BottomSheet';
import { formatDelay } from './DelayPicker';
import { PinKeypad } from './PinKeypad';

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
  const [sessionLocked, setSessionLocked] = useState(false);

  useEffect(() => {
    if (!request) return;
    setUnlocked(settings.pinHash.length === 0);
    setPin('');
    setError('');
    setChecking(false);
    setSessionLocked(false);
    setLeft(settings.delaySeconds);
  }, [request, settings.pinHash, settings.delaySeconds]);

  useEffect(() => {
    if (!request || !unlocked || left <= 0) return;
    const id = window.setInterval(() => {
      setLeft((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => window.clearInterval(id);
  }, [request, unlocked, left]);

  const checkPin = async () => {
    const wait = Math.ceil((settings.pinLockedUntil - Date.now()) / 1000);
    if (wait > 0 && wait <= 3600) {
      setError(`Too many tries. Wait ${formatDelay(wait)}`);
      return;
    }
    setChecking(true);
    const ok = await verifyPinHash(pin, settings.pinHash);
    setChecking(false);
    setPin('');
    if (ok) {
      onUpdateSettings((prev) => ({ ...prev, pinFailures: 0, pinLockedUntil: 0 }));
      setUnlocked(true);
    } else {
      const maxAttempts = settings.pinMaxAttempts;
      const immediateLockout = settings.pinLockoutSeconds === 0;
      const lockoutMs = Math.max(15, settings.pinLockoutSeconds) * 1000;
      const nextFailures = settings.pinFailures + 1;
      const willLock = maxAttempts > 0 && nextFailures % maxAttempts === 0;
      if (willLock && immediateLockout) {
        setSessionLocked(true);
        setError('Too many tries. Locked immediately — close and reopen to retry.');
      } else {
        setError(
          willLock
            ? `Wrong PIN. Locked for ${formatDelay(settings.pinLockoutSeconds)}.`
            : maxAttempts > 0
              ? `Wrong PIN (${maxAttempts - (nextFailures % maxAttempts)} tries left)`
              : 'Wrong PIN'
        );
      }
      onUpdateSettings((prev) => {
        const failures = prev.pinFailures + 1;
        return {
          ...prev,
          pinFailures: failures,
          pinLockedUntil:
            maxAttempts > 0 && failures % maxAttempts === 0 && !immediateLockout
              ? Date.now() + lockoutMs
              : prev.pinLockedUntil,
        };
      });
    }
  };

  const confirmEnabled = unlocked
    ? left === 0
    : !sessionLocked && pin.length >= 4 && !checking;

  const handleConfirm = () => {
    if (!request) return;
    if (unlocked) {
      const action = request.action;
      onClose();
      action();
    } else {
      void checkPin();
    }
  };

  return (
    <BottomSheet
      open={request !== null}
      onClose={onClose}
      title={unlocked ? 'Please confirm' : 'Enter PIN'}
    >
      {!unlocked ? (
        <PinKeypad
          value={pin}
          disabled={sessionLocked || checking}
          error={error}
          onChange={(next) => {
            setPin(next);
            setError('');
          }}
          onSubmit={() => {
            if (confirmEnabled) void checkPin();
          }}
        />
      ) : left > 0 ? (
        <div className="py-4 text-center">
          <div
            className="text-[44px] font-medium leading-none tabular-nums"
            style={{ color: 'var(--bm-primary)' }}
          >
            {formatDelay(left)}
          </div>
          <p
            className="mt-3 text-[14px] leading-relaxed"
            style={{ color: 'var(--bm-on-surface-variant)' }}
          >
            Wait before this change. You can still cancel.
          </p>
        </div>
      ) : (
        <p
          className="py-2 text-[14px] leading-relaxed"
          style={{ color: 'var(--bm-on-surface-variant)' }}
        >
          This will make protection weaker. Continue?
        </p>
      )}

      <div className="mt-6 flex items-center justify-end gap-2">
        <button
          type="button"
          onClick={onClose}
          className="px-5 h-11 rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 transition-colors hover:bg-black/5 dark:hover:bg-white/5"
          style={{ color: 'var(--bm-primary)' }}
        >
          Cancel
        </button>
        <button
          type="button"
          disabled={!confirmEnabled}
          onClick={handleConfirm}
          className="px-6 h-11 rounded-full text-[14px] font-medium whitespace-nowrap shrink-0 transition-opacity disabled:opacity-40"
          style={{
            backgroundColor: 'var(--bm-primary)',
            color: 'var(--bm-on-primary)',
          }}
        >
          {unlocked ? 'Continue' : checking ? 'Checking…' : 'Unlock'}
        </button>
      </div>
    </BottomSheet>
  );
}
