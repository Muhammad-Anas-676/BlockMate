import { Accent, ThemeMode } from '../theme/tonal';
import { AppEntry } from '../core/appCatalog';
import { Reason } from '../core/rules';

const STORAGE_KEY = 'blockmate_settings_v2';
const LEGACY_KEY = 'blockmate_settings_v1';

export type StatsBreakdown = Record<Reason, number>;

export const EMPTY_STATS: StatsBreakdown = {
  [Reason.OWN_LIST]: 0,
  [Reason.SOCIAL]: 0,
  [Reason.ADS]: 0,
  [Reason.ADULT]: 0,
  [Reason.BROWSER_DNS]: 0,
  [Reason.APP]: 0,
};

export interface Settings {
  mode: ThemeMode;
  accent: Accent;
  blockOwn: boolean;
  blockAdult: boolean;
  blockAds: boolean;
  blockSocial: boolean;
  appBlockerOn: boolean;
  blockList: string[];
  allowList: string[];
  blockedApps: string[];
  customApps: AppEntry[];
  pinHash: string;
  pinLength: 4 | 6;
  pinMaxAttempts: number;
  pinLockoutSeconds: number;
  delaySeconds: number;
  pinFailures: number;
  pinLockedUntil: number;
  scheduleOn: boolean;
  scheduleStart: number;
  scheduleEnd: number;
  autoStart: boolean;
  totalBlocked: number;
  statsByReason: StatsBreakdown;
  vpnConsentGiven: boolean;
  accessibilityConsentGiven: boolean;
  dismissedRecommendations: string[];
}

export const DEFAULT_SETTINGS: Settings = {
  mode: ThemeMode.LIGHT,
  accent: Accent.BLUE,
  blockOwn: true,
  blockAdult: false,
  blockAds: false,
  blockSocial: false,
  appBlockerOn: false,
  blockList: [],
  allowList: [],
  blockedApps: [],
  customApps: [],
  pinHash: '',
  pinLength: 4,
  pinMaxAttempts: 5,
  pinLockoutSeconds: 30,
  delaySeconds: 0,
  pinFailures: 0,
  pinLockedUntil: 0,
  scheduleOn: false,
  scheduleStart: 22 * 60,
  scheduleEnd: 6 * 60,
  autoStart: false,
  totalBlocked: 0,
  statsByReason: { ...EMPTY_STATS },
  vpnConsentGiven: false,
  accessibilityConsentGiven: false,
  dismissedRecommendations: [],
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

function toStats(val: unknown): StatsBreakdown {
  const base = { ...EMPTY_STATS };
  if (!val || typeof val !== 'object') return base;
  const obj = val as Record<string, unknown>;
  for (const key of Object.values(Reason)) {
    const n = obj[key];
    if (typeof n === 'number' && Number.isFinite(n) && n >= 0) {
      base[key] = n;
    }
  }
  return base;
}

function toCustomApps(val: unknown): AppEntry[] {
  if (!Array.isArray(val)) return [];
  return val.filter((item): item is AppEntry => {
    if (!item || typeof item !== 'object') return false;
    const o = item as Record<string, unknown>;
    return (
      typeof o.packageName === 'string' &&
      typeof o.label === 'string' &&
      typeof o.category === 'string' &&
      typeof o.color === 'string'
    );
  });
}

export function loadSettings(): Settings {
  try {
    const raw = localStorage.getItem(STORAGE_KEY) ?? localStorage.getItem(LEGACY_KEY);
    if (!raw) return { ...DEFAULT_SETTINGS, statsByReason: { ...EMPTY_STATS } };
    const p = JSON.parse(raw) as Record<string, unknown>;
    return {
      mode: isThemeMode(p.mode) ? p.mode : DEFAULT_SETTINGS.mode,
      accent: isAccent(p.accent) ? p.accent : DEFAULT_SETTINGS.accent,
      blockOwn: typeof p.blockOwn === 'boolean' ? p.blockOwn : DEFAULT_SETTINGS.blockOwn,
      blockAdult: typeof p.blockAdult === 'boolean' ? p.blockAdult : DEFAULT_SETTINGS.blockAdult,
      blockAds: typeof p.blockAds === 'boolean' ? p.blockAds : DEFAULT_SETTINGS.blockAds,
      blockSocial: typeof p.blockSocial === 'boolean' ? p.blockSocial : DEFAULT_SETTINGS.blockSocial,
      appBlockerOn: typeof p.appBlockerOn === 'boolean' ? p.appBlockerOn : false,
      blockList: toStringArray(p.blockList),
      allowList: toStringArray(p.allowList),
      blockedApps: toStringArray(p.blockedApps),
      customApps: toCustomApps(p.customApps),
      pinHash: typeof p.pinHash === 'string' ? p.pinHash : '',
      pinLength: p.pinLength === 6 ? 6 : 4,
      pinMaxAttempts:
        typeof p.pinMaxAttempts === 'number' && Number.isFinite(p.pinMaxAttempts)
          ? Math.max(0, Math.min(20, Math.round(p.pinMaxAttempts)))
          : DEFAULT_SETTINGS.pinMaxAttempts,
      pinLockoutSeconds:
        typeof p.pinLockoutSeconds === 'number' && Number.isFinite(p.pinLockoutSeconds)
          ? Math.max(0, Math.min(3600, Math.round(p.pinLockoutSeconds)))
          : DEFAULT_SETTINGS.pinLockoutSeconds,
      delaySeconds:
        typeof p.delaySeconds === 'number' && Number.isFinite(p.delaySeconds)
          ? Math.max(0, Math.min(3600, Math.round(p.delaySeconds)))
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
      statsByReason: toStats(p.statsByReason),
      vpnConsentGiven: typeof p.vpnConsentGiven === 'boolean' ? p.vpnConsentGiven : false,
      accessibilityConsentGiven:
        typeof p.accessibilityConsentGiven === 'boolean' ? p.accessibilityConsentGiven : false,
      dismissedRecommendations: toStringArray(p.dismissedRecommendations),
    };
  } catch {
    return { ...DEFAULT_SETTINGS, statsByReason: { ...EMPTY_STATS } };
  }
}

export function saveSettings(settings: Settings): void {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(settings));
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}
