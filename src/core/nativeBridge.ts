import { ADS_DOMAINS, SOCIAL_DOMAINS } from './assets';
import { AppEntry, isProtectedPackage } from './appCatalog';
import { Reason } from './rules';
import type { Settings } from '../data/settings';

export interface RealtimeDeviceInfo {
  source: 'android-native' | 'web-browser';
  updatedAt: number;
  manufacturer: string;
  brand: string;
  model: string;
  device: string;
  osName: string;
  osVersion: string;
  sdkInt: number | null;
  securityPatch: string | null;
  cpuAbi: string | null;
  cpuCores: number;
  totalRamMb: number | null;
  availableRamMb: number | null;
  totalStorageGb: number | null;
  freeStorageGb: number | null;
  batteryPercent: number | null;
  isCharging: boolean | null;
  screenWidth: number;
  screenHeight: number;
  pixelRatio: number;
  densityDpi: number | null;
  refreshRateHz: number | null;
  networkType: string;
  batteryUnrestricted: boolean | null;
  privateDnsMode: string | null;
  language: string;
  timezone: string;
}

export interface NativeLogItem {
  id: number;
  time: number;
  domain: string;
  reason: Reason;
}

export interface NativeProtectionStatus {
  vpnRunning: boolean;
  vpnPrepared: boolean;
  accessibilityEnabled: boolean;
  privateDnsMode: string | null;
  totalBlocked: number;
  statsByReason: Record<Reason, number>;
  recentLogs: NativeLogItem[];
}

export interface StartVpnResult {
  started: boolean;
  vpnRunning: boolean;
  reason?: string;
}

interface NativeInstalledAppRaw {
  packageName: string;
  label: string;
  category?: string;
  icon?: string;
  isSystem?: boolean;
  protected?: boolean;
}

interface NativeRulesPayload {
  blockOwn: boolean;
  blockAdult: boolean;
  blockAds: boolean;
  blockSocial: boolean;
  appBlockerOn: boolean;
  scheduleOn: boolean;
  scheduleStart: number;
  scheduleEnd: number;
  blockList: string[];
  allowList: string[];
  socialList: string[];
  adsList: string[];
  blockedApps: string[];
}

interface BlockMateNativePlugin {
  getInstalledApps: () => Promise<{ apps: NativeInstalledAppRaw[] }>;
  getDeviceInfo: () => Promise<Partial<RealtimeDeviceInfo>>;
  syncRules: (rules: NativeRulesPayload) => Promise<{ ok: boolean }>;
  startVpn: () => Promise<StartVpnResult>;
  stopVpn: () => Promise<{ vpnRunning: boolean }>;
  getProtectionStatus: () => Promise<Partial<NativeProtectionStatus>>;
  clearBlockLog: () => Promise<{ ok: boolean }>;
  openAccessibilitySettings: () => Promise<{ ok: boolean }>;
  openPrivateDnsSettings: () => Promise<{ ok: boolean }>;
}

interface CapacitorWindow extends Window {
  Capacitor?: {
    isNativePlatform?: () => boolean;
    getPlatform?: () => string;
    Plugins?: {
      BlockMateNative?: BlockMateNativePlugin;
    };
  };
}

function getPlugin(): BlockMateNativePlugin | null {
  if (typeof window === 'undefined') return null;
  const w = window as CapacitorWindow;
  return w.Capacitor?.Plugins?.BlockMateNative ?? null;
}

export function isNativeAndroid(): boolean {
  if (typeof window === 'undefined') return false;
  const w = window as CapacitorWindow;
  return Boolean(w.Capacitor?.isNativePlatform?.() && getPlugin());
}

const VALID_REASONS = new Set<string>(Object.values(Reason));

export async function syncNativeRules(settings: Settings): Promise<boolean> {
  const plugin = getPlugin();
  if (!plugin?.syncRules) return false;
  try {
    await plugin.syncRules({
      blockOwn: settings.blockOwn,
      blockAdult: settings.blockAdult,
      blockAds: settings.blockAds,
      blockSocial: settings.blockSocial,
      appBlockerOn: settings.appBlockerOn,
      scheduleOn: settings.scheduleOn,
      scheduleStart: settings.scheduleStart,
      scheduleEnd: settings.scheduleEnd,
      blockList: settings.blockList,
      allowList: settings.allowList,
      socialList: SOCIAL_DOMAINS,
      adsList: ADS_DOMAINS,
      blockedApps: settings.blockedApps,
    });
    return true;
  } catch {
    return false;
  }
}

export async function startNativeVpn(): Promise<StartVpnResult> {
  const plugin = getPlugin();
  if (!plugin?.startVpn) {
    return { started: false, vpnRunning: false, reason: 'not_native' };
  }
  try {
    const res = await plugin.startVpn();
    return {
      started: Boolean(res?.started),
      vpnRunning: Boolean(res?.vpnRunning),
      reason: typeof res?.reason === 'string' ? res.reason : undefined,
    };
  } catch {
    return { started: false, vpnRunning: false, reason: 'error' };
  }
}

export async function stopNativeVpn(): Promise<boolean> {
  const plugin = getPlugin();
  if (!plugin?.stopVpn) return false;
  try {
    const res = await plugin.stopVpn();
    return !res?.vpnRunning;
  } catch {
    return false;
  }
}

export async function getNativeProtectionStatus(): Promise<NativeProtectionStatus | null> {
  const plugin = getPlugin();
  if (!plugin?.getProtectionStatus) return null;
  try {
    const res = await plugin.getProtectionStatus();
    const stats: Record<Reason, number> = {
      [Reason.OWN_LIST]: 0,
      [Reason.SOCIAL]: 0,
      [Reason.ADS]: 0,
      [Reason.ADULT]: 0,
      [Reason.BROWSER_DNS]: 0,
      [Reason.APP]: 0,
    };
    if (res?.statsByReason && typeof res.statsByReason === 'object') {
      for (const r of Object.values(Reason)) {
        const val = res.statsByReason[r];
        if (typeof val === 'number' && Number.isFinite(val) && val >= 0) {
          stats[r] = val;
        }
      }
    }
    const recentLogs: NativeLogItem[] = [];
    if (Array.isArray(res?.recentLogs)) {
      for (const item of res.recentLogs) {
        if (
          item &&
          typeof item.id === 'number' &&
          typeof item.time === 'number' &&
          typeof item.domain === 'string' &&
          typeof item.reason === 'string' &&
          VALID_REASONS.has(item.reason)
        ) {
          recentLogs.push({
            id: item.id,
            time: item.time,
            domain: item.domain,
            reason: item.reason as Reason,
          });
        }
      }
    }
    return {
      vpnRunning: Boolean(res?.vpnRunning),
      vpnPrepared: Boolean(res?.vpnPrepared),
      accessibilityEnabled: Boolean(res?.accessibilityEnabled),
      privateDnsMode: typeof res?.privateDnsMode === 'string' ? res.privateDnsMode : null,
      totalBlocked:
        typeof res?.totalBlocked === 'number' && Number.isFinite(res.totalBlocked)
          ? res.totalBlocked
          : 0,
      statsByReason: stats,
      recentLogs,
    };
  } catch {
    return null;
  }
}

export async function clearNativeBlockLog(): Promise<void> {
  const plugin = getPlugin();
  if (!plugin?.clearBlockLog) return;
  try {
    await plugin.clearBlockLog();
  } catch {
    // Ignore
  }
}

export async function openNativeAccessibilitySettings(): Promise<void> {
  const plugin = getPlugin();
  if (!plugin?.openAccessibilitySettings) return;
  try {
    await plugin.openAccessibilitySettings();
  } catch {
    // Ignore
  }
}

export async function openNativePrivateDnsSettings(): Promise<void> {
  const plugin = getPlugin();
  if (!plugin?.openPrivateDnsSettings) return;
  try {
    await plugin.openPrivateDnsSettings();
  } catch {
    // Ignore
  }
}

const VALID_CATEGORIES = new Set<AppEntry['category']>([
  'Social',
  'Video',
  'Games',
  'Messaging',
  'Browser',
  'Other',
]);

const FALLBACK_COLORS = [
  '#2563EB',
  '#4338CA',
  '#6D28D9',
  '#0369A1',
  '#0F766E',
  '#15803D',
  '#B45309',
  '#C2410C',
  '#B91C1C',
];

function colorForPackage(pkg: string): string {
  let hash = 0;
  for (let i = 0; i < pkg.length; i++) {
    hash = (hash * 31 + pkg.charCodeAt(i)) | 0;
  }
  return FALLBACK_COLORS[Math.abs(hash) % FALLBACK_COLORS.length];
}

function guessCategory(raw: NativeInstalledAppRaw): AppEntry['category'] {
  if (raw.category && VALID_CATEGORIES.has(raw.category as AppEntry['category'])) {
    return raw.category as AppEntry['category'];
  }
  const pkg = raw.packageName.toLowerCase();
  if (/instagram|facebook|twitter|snapchat|reddit|linkedin|pinterest|threads/.test(pkg)) {
    return 'Social';
  }
  if (/youtube|tiktok|musically|netflix|twitch|vlc|video|hotstar|prime/.test(pkg)) {
    return 'Video';
  }
  if (/whatsapp|telegram|discord|signal|messenger|viber|slack|teams/.test(pkg)) {
    return 'Messaging';
  }
  if (/chrome|firefox|opera|brave|edge|browser|safari|duckduckgo/.test(pkg)) {
    return 'Browser';
  }
  if (/game|pubg|supercell|roblox|minecraft|clash|cod|garena|freefire/.test(pkg)) {
    return 'Games';
  }
  return 'Other';
}

/**
 * Fetches real installed apps with base64 PNG icons when running inside the
 * BlockMate Android APK (Capacitor + BlockMateNativePlugin).
 * Returns null in web browsers where OS package scanning is blocked by sandbox.
 */
export async function fetchNativeInstalledApps(): Promise<AppEntry[] | null> {
  const plugin = getPlugin();
  if (!plugin) return null;
  try {
    const res = await plugin.getInstalledApps();
    if (!res || !Array.isArray(res.apps)) return null;
    const seen = new Set<string>();
    const apps: AppEntry[] = [];
    for (const item of res.apps) {
      if (!item?.packageName || seen.has(item.packageName)) continue;
      seen.add(item.packageName);
      const isProt = Boolean(item.protected || isProtectedPackage(item.packageName));
      apps.push({
        packageName: item.packageName,
        label: item.label?.trim() || item.packageName,
        category: guessCategory(item),
        color: colorForPackage(item.packageName),
        icon:
          typeof item.icon === 'string' && item.icon.startsWith('data:image/')
            ? item.icon
            : undefined,
        protected: isProt,
      });
    }
    apps.sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base' }));
    return apps;
  } catch {
    return null;
  }
}

interface BatteryManagerLike {
  level: number;
  charging: boolean;
}

interface NavigatorExt extends Navigator {
  deviceMemory?: number;
  connection?: {
    effectiveType?: string;
    type?: string;
  };
  getBattery?: () => Promise<BatteryManagerLike>;
}

/**
 * Reads real-time device telemetry. Inside the Android APK it pulls native
 * Build, ActivityManager RAM, StatFs storage, BatteryManager, Display, Power,
 * Connectivity, and Private DNS mode. In web browsers it reads live Navigator,
 * Screen, Network, and Battery APIs.
 */
export async function fetchRealtimeDeviceInfo(): Promise<RealtimeDeviceInfo> {
  const plugin = getPlugin();
  const nav = (typeof navigator !== 'undefined' ? navigator : {}) as NavigatorExt;
  const tz =
    typeof Intl !== 'undefined'
      ? Intl.DateTimeFormat().resolvedOptions().timeZone || 'Unknown'
      : 'Unknown';

  if (plugin) {
    try {
      const native = await plugin.getDeviceInfo();
      return {
        source: 'android-native',
        updatedAt: Date.now(),
        manufacturer: String(native.manufacturer || 'Android'),
        brand: String(native.brand || native.manufacturer || 'Android'),
        model: String(native.model || 'Device'),
        device: String(native.device || ''),
        osName: 'Android',
        osVersion: String(native.osVersion || 'Unknown'),
        sdkInt: typeof native.sdkInt === 'number' ? native.sdkInt : null,
        securityPatch: native.securityPatch || null,
        cpuAbi: native.cpuAbi || null,
        cpuCores:
          typeof native.cpuCores === 'number' && native.cpuCores > 0
            ? native.cpuCores
            : nav.hardwareConcurrency || 4,
        totalRamMb: typeof native.totalRamMb === 'number' ? native.totalRamMb : null,
        availableRamMb:
          typeof native.availableRamMb === 'number' ? native.availableRamMb : null,
        totalStorageGb:
          typeof native.totalStorageGb === 'number' ? native.totalStorageGb : null,
        freeStorageGb:
          typeof native.freeStorageGb === 'number' ? native.freeStorageGb : null,
        batteryPercent:
          typeof native.batteryPercent === 'number' && native.batteryPercent >= 0
            ? native.batteryPercent
            : null,
        isCharging: typeof native.isCharging === 'boolean' ? native.isCharging : null,
        screenWidth:
          typeof native.screenWidth === 'number'
            ? native.screenWidth
            : window.screen?.width || 0,
        screenHeight:
          typeof native.screenHeight === 'number'
            ? native.screenHeight
            : window.screen?.height || 0,
        pixelRatio: window.devicePixelRatio || 1,
        densityDpi: typeof native.densityDpi === 'number' ? native.densityDpi : null,
        refreshRateHz:
          typeof native.refreshRateHz === 'number'
            ? Math.round(native.refreshRateHz)
            : null,
        networkType: String(native.networkType || (nav.onLine ? 'Online' : 'Offline')),
        batteryUnrestricted:
          typeof native.batteryUnrestricted === 'boolean'
            ? native.batteryUnrestricted
            : null,
        privateDnsMode: native.privateDnsMode || null,
        language: nav.language || 'en',
        timezone: tz,
      };
    } catch {
      // Fall through to browser telemetry
    }
  }

  let batteryPercent: number | null = null;
  let isCharging: boolean | null = null;
  if (typeof nav.getBattery === 'function') {
    try {
      const bat = await nav.getBattery();
      batteryPercent = Math.round(bat.level * 100);
      isCharging = Boolean(bat.charging);
    } catch {
      // Battery API unavailable or denied
    }
  }

  let storageTotalGb: number | null = null;
  let storageFreeGb: number | null = null;
  if (typeof navigator !== 'undefined' && navigator.storage?.estimate) {
    try {
      const est = await navigator.storage.estimate();
      if (typeof est.quota === 'number' && est.quota > 0) {
        storageTotalGb = Number((est.quota / 1024 ** 3).toFixed(1));
        const used = typeof est.usage === 'number' ? est.usage : 0;
        storageFreeGb = Number((Math.max(0, est.quota - used) / 1024 ** 3).toFixed(1));
      }
    } catch {
      // Storage API unavailable
    }
  }

  const ua = nav.userAgent || '';
  const androidMatch = ua.match(/Android\s+([\d.]+)/i);
  const iosMatch = ua.match(/OS\s+([\d_]+)\s+like Mac/i);
  const isWindows = /Windows/i.test(ua);
  const isMac = /Macintosh|Mac OS X/i.test(ua);
  const isLinux = /Linux/i.test(ua) && !androidMatch;

  const osName = androidMatch
    ? 'Android'
    : iosMatch
      ? 'iOS'
      : isWindows
        ? 'Windows'
        : isMac
          ? 'macOS'
          : isLinux
            ? 'Linux'
            : 'Web';
  const osVersion = androidMatch
    ? androidMatch[1]
    : iosMatch
      ? iosMatch[1].replace(/_/g, '.')
      : nav.platform || 'Browser';

  const netType = !nav.onLine
    ? 'Offline'
    : nav.connection?.type || nav.connection?.effectiveType?.toUpperCase() || 'Online';

  return {
    source: 'web-browser',
    updatedAt: Date.now(),
    manufacturer: osName,
    brand: osName,
    model: androidMatch ? 'Android WebView / Browser' : 'Web Browser',
    device: nav.platform || '',
    osName,
    osVersion,
    sdkInt: null,
    securityPatch: null,
    cpuAbi: null,
    cpuCores: nav.hardwareConcurrency || 4,
    totalRamMb:
      typeof nav.deviceMemory === 'number' && nav.deviceMemory > 0
        ? Math.round(nav.deviceMemory * 1024)
        : null,
    availableRamMb: null,
    totalStorageGb: storageTotalGb,
    freeStorageGb: storageFreeGb,
    batteryPercent,
    isCharging,
    screenWidth: typeof window !== 'undefined' ? window.screen?.width || 0 : 0,
    screenHeight: typeof window !== 'undefined' ? window.screen?.height || 0 : 0,
    pixelRatio: typeof window !== 'undefined' ? window.devicePixelRatio || 1 : 1,
    densityDpi: null,
    refreshRateHz: null,
    networkType: netType,
    batteryUnrestricted: null,
    privateDnsMode: null,
    language: nav.language || 'en',
    timezone: tz,
  };
}
