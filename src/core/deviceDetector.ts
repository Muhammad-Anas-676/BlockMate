import { LITE_ITERATIONS, MODERN_ITERATIONS, STANDARD_ITERATIONS } from './pinHasher';

export enum MotionTier {
  LITE_MOTION = 'LITE_MOTION',
  RICH_MOTION = 'RICH_MOTION',
}

export type OemProfile =
  | 'Xiaomi / Redmi / Poco'
  | 'Samsung'
  | 'Oppo / Realme'
  | 'Vivo'
  | 'OnePlus'
  | 'Stock / Pixel'
  | 'Desktop / Web';

export interface DeviceRecommendation {
  id: string;
  title: string;
  summary: string;
  actionLabel: string;
  priority: 'high' | 'medium' | 'low';
  kind: 'private-dns' | 'restricted-settings' | 'oem-battery' | 'motion-lite';
}

export interface DeviceDiagnostics {
  motionTier: MotionTier;
  motionReason: string;
  recommendedPinIterations: number;
  platformLabel: string;
  oemProfile: OemProfile;
  hardwareCores: number;
  memoryGb: number | null;
  reducedMotion: boolean;
  isMobileAndroid: boolean;
  androidVersion: number | null;
  recommendations: DeviceRecommendation[];
}

function detectOem(ua: string): OemProfile {
  const lower = ua.toLowerCase();
  if (/xiaomi|redmi|poco|miui|hyperos/.test(lower)) return 'Xiaomi / Redmi / Poco';
  if (/samsung|sm-|gt-/.test(lower)) return 'Samsung';
  if (/oppo|realme|cph|rmx|coloros/.test(lower)) return 'Oppo / Realme';
  if (/vivo|v2\d{3}|funtouch/.test(lower)) return 'Vivo';
  if (/oneplus|oxygen/.test(lower)) return 'OnePlus';
  if (/android/.test(lower)) return 'Stock / Pixel';
  return 'Desktop / Web';
}

function detectAndroidVersion(ua: string): number | null {
  const m = ua.match(/Android\s+(\d+(?:\.\d+)?)/i);
  if (!m) return null;
  const v = parseFloat(m[1]);
  return Number.isFinite(v) ? v : null;
}

export function detectDevice(): DeviceDiagnostics {
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const cores = typeof navigator !== 'undefined' ? navigator.hardwareConcurrency || 4 : 4;
  const memoryGb =
    typeof navigator !== 'undefined' && 'deviceMemory' in navigator
      ? Number((navigator as Navigator & { deviceMemory?: number }).deviceMemory) || null
      : null;
  const reducedMotion =
    typeof window !== 'undefined' &&
    window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

  const androidVersion = detectAndroidVersion(ua);
  const isMobileAndroid = androidVersion !== null;
  const oemProfile = detectOem(ua);

  const lowMemory = memoryGb !== null && memoryGb <= 3;
  const lowCores = cores <= 4;
  const oldAndroid = androidVersion !== null && androidVersion < 11;

  let motionTier = MotionTier.RICH_MOTION;
  let motionReason = 'Modern hardware detected';

  if (reducedMotion) {
    motionTier = MotionTier.LITE_MOTION;
    motionReason = 'System reduced-motion preference is ON';
  } else if (oldAndroid) {
    motionTier = MotionTier.LITE_MOTION;
    motionReason = `Legacy Android ${androidVersion} detected`;
  } else if (lowMemory) {
    motionTier = MotionTier.LITE_MOTION;
    motionReason = `Low RAM (${memoryGb} GB) detected`;
  } else if (lowCores && isMobileAndroid) {
    motionTier = MotionTier.LITE_MOTION;
    motionReason = `Entry CPU (${cores} cores) detected`;
  }

  const recommendedPinIterations =
    motionTier === MotionTier.LITE_MOTION
      ? LITE_ITERATIONS
      : cores >= 8 && (memoryGb === null || memoryGb >= 6)
        ? MODERN_ITERATIONS
        : STANDARD_ITERATIONS;

  const recommendations: DeviceRecommendation[] = [];

  if (androidVersion === null || androidVersion >= 9) {
    recommendations.push({
      id: 'private-dns',
      title: 'Disable Private DNS / Browser Secure DNS',
      summary:
        'Private DNS or browser DoH can bypass local filtering. Set Private DNS to Off in Network settings when using Android.',
      actionLabel: 'View guide',
      priority: 'high',
      kind: 'private-dns',
    });
  }

  if (androidVersion !== null && androidVersion >= 13) {
    recommendations.push({
      id: 'restricted-settings',
      title: 'Allow restricted settings for App Blocker',
      summary:
        'On Android 13+, sideloaded apps need Restricted Settings enabled in App Info before turning on Accessibility.',
      actionLabel: '3-step guide',
      priority: 'medium',
      kind: 'restricted-settings',
    });
  }

  if (isMobileAndroid && oemProfile !== 'Desktop / Web') {
    const oemTip =
      oemProfile === 'Xiaomi / Redmi / Poco'
        ? 'Enable Autostart and set battery saver to "No restrictions" in HyperOS/MIUI.'
        : oemProfile === 'Samsung'
          ? 'Add BlockMate to "Never sleeping apps" under Device care > Battery.'
          : oemProfile === 'Oppo / Realme'
            ? 'Enable Allow auto-launch and Allow background activity in ColorOS battery settings.'
            : oemProfile === 'Vivo'
              ? 'Allow high background power consumption and Autostart in iManager.'
              : oemProfile === 'OnePlus'
                ? 'Set battery optimization to "Don’t optimize" and lock the app in recents.'
                : 'Exclude BlockMate from battery optimization and enable Always-on VPN.';
    recommendations.push({
      id: 'oem-battery',
      title: `${oemProfile} background survival`,
      summary: oemTip,
      actionLabel: 'Learn how',
      priority: 'medium',
      kind: 'oem-battery',
    });
  }

  if (motionTier === MotionTier.LITE_MOTION) {
    recommendations.push({
      id: 'motion-lite',
      title: 'Lite motion mode active',
      summary: `${motionReason}. BlockMate automatically uses crisp, lightweight transitions and calibrated PIN hashing.`,
      actionLabel: 'Details',
      priority: 'low',
      kind: 'motion-lite',
    });
  }

  const platformLabel = isMobileAndroid
    ? `Android ${androidVersion} · ${oemProfile}`
    : `${oemProfile} · ${cores} cores${memoryGb ? ` · ${memoryGb} GB RAM` : ''}`;

  return {
    motionTier,
    motionReason,
    recommendedPinIterations,
    platformLabel,
    oemProfile,
    hardwareCores: cores,
    memoryGb,
    reducedMotion,
    isMobileAndroid,
    androidVersion,
    recommendations,
  };
}
