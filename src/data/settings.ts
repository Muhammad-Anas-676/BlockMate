import { Accent, ThemeMode } from '../theme/tonal';

const STORAGE_KEY = 'blockmate_settings_v1';

export interface Settings {
  mode: ThemeMode;
  accent: Accent;
  blockOwn: boolean;
  blockAdult: boolean;
  blockAds: boolean;
  blockSocial: boolean;
  blockList: string[];
  allowList: string[];
  pinHash: string;
  delaySeconds: number;
  pinFailures: number;
  pinLockedUntil: number;
  scheduleOn: boolean;
  scheduleStart: number;
  scheduleEnd: number;
  autoStart: boolean;
  totalBlocked: number;
}

export const DEFAULT_SETTINGS: Settings = {
  mode: ThemeMode.LIGHT,
  accent: Accent.BLUE,
  blockOwn: true,
  blockAdult: false,
  blockAds: false,
  blockSocial: false,
  blockList: [],
  allowList: [],
  pinHash: '',
  delaySeconds: 0,
  pinFailures: 0,
  pinLockedUntil: 0,
  scheduleOn: false,
  scheduleStart: 22 * 60,
  scheduleEnd: 6 * 60,
  autoStart: false,
  totalBlocked: 0,
};

function isThemeMode(val: unknown): val is ThemeMode {
  return typeof val === 'string' && Object.values(ThemeMode).includes(val as ThemeMode);
}

function isAccent(val: unknown): val is Accent {
  return typeof val === 'string' && Object.values(Accent).includes(val as Accent);
}

function toStringArray(val: unknown): string[] {
  if (!Array.isArray(val)) return [];
  return Array.from(new Set(val.filter((item): item is string => typeof item === 'string')));
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS };
    const p = JSON.parse(raw) as Record<string, unknown>;
    return {
      mode: isThemeMode(p.mode) ? p.mode : DEFAULT_SETTINGS.mode,
      accent: isAccent(p.accent) ? p.accent : DEFAULT_SETTINGS.accent,
      blockOwn: typeof p.blockOwn === 'boolean' ? p.blockOwn : DEFAULT_SETTINGS.blockOwn,
      blockAdult: typeof p.blockAdult === 'boolean' ? p.blockAdult : DEFAULT_SETTINGS.blockAdult,
      blockAds: typeof p.blockAds === 'boolean' ? p.blockAds : DEFAULT_SETTINGS.blockAds,
      blockSocial: typeof p.blockSocial === 'boolean' ? p.blockSocial : DEFAULT_SETTINGS.blockSocial,
      blockList: toStringArray(p.blockList),
      allowList: toStringArray(p.allowList),
      pinHash: typeof p.pinHash === 'string' ? p.pinHash : '',
      delaySeconds:
        typeof p.delaySeconds === 'number' && Number.isFinite(p.delaySeconds)
          ? p.delaySeconds
          : 0,
      pinFailures:
        typeof p.pinFailures === 'number' && Number.isFinite(p.pinFailures)
          ? p.pinFailures
          : 0,
      pinLockedUntil:
        typeof p.pinLockedUntil === 'number' && Number.isFinite(p.pinLockedUntil)
          ? p.pinLockedUntil
          : 0,
      scheduleOn: typeof p.scheduleOn === 'boolean' ? p.scheduleOn : false,
      scheduleStart:
        typeof p.scheduleStart === 'number' && Number.isFinite(p.scheduleStart)
          ? p.scheduleStart
          : 22 * 60,
      scheduleEnd:
        typeof p.scheduleEnd === 'number' && Number.isFinite(p.scheduleEnd)
          ? p.scheduleEnd
          : 6 * 60,
      autoStart: typeof p.autoStart === 'boolean' ? p.autoStart : false,
      totalBlocked:
        typeof p.totalBlocked === 'number' && Number.isFinite(p.totalBlocked)
          ? p.totalBlocked
          : 0,
    };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}
