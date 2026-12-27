// App catalog and lockout-safety rules for the Installed App Blocker.

export interface AppEntry {
  packageName: string;
  label: string;
  category: 'Social' | 'Video' | 'Games' | 'Messaging' | 'Browser' | 'Other';
  color: string;
  icon?: string;
  protected?: boolean;
}

/**
 * Critical system, emergency, dialer, and BlockMate itself can never be blocked
 * to prevent accidental device lockout.
 */
export const PROTECTED_PACKAGES = new Set<string>([
  'com.blockmate.madebyanas',
  'com.android.settings',
  'com.android.dialer',
  'com.google.android.dialer',
  'com.android.phone',
  'com.android.emergency',
  'com.android.systemui',
  'com.android.launcher',
  'com.google.android.apps.nexuslauncher',
  'com.android.permissioncontroller',
]);

export function isProtectedPackage(pkg: string): boolean {
  const lower = pkg.trim().toLowerCase();
  if (!lower) return true;
  if (PROTECTED_PACKAGES.has(lower)) return true;
  if (lower.includes('.emergency') || lower.includes('.dialer') || lower === 'android') {
    return true;
  }
  return false;
}

export const COMMON_APPS: AppEntry[] = [
  { packageName: 'com.instagram.android', label: 'Instagram', category: 'Social', color: '#E1306C' },
  { packageName: 'com.zhiliaoapp.musically', label: 'TikTok', category: 'Video', color: '#111827' },
  { packageName: 'com.facebook.katana', label: 'Facebook', category: 'Social', color: '#1877F2' },
  { packageName: 'com.twitter.android', label: 'X (Twitter)', category: 'Social', color: '#0F172A' },
  { packageName: 'com.snapchat.android', label: 'Snapchat', category: 'Social', color: '#CA8A04' },
  { packageName: 'com.reddit.frontpage', label: 'Reddit', category: 'Social', color: '#EA580C' },
  { packageName: 'com.google.android.youtube', label: 'YouTube', category: 'Video', color: '#DC2626' },
  { packageName: 'com.netflix.mediaclient', label: 'Netflix', category: 'Video', color: '#B91C1C' },
  { packageName: 'tv.twitch.android.app', label: 'Twitch', category: 'Video', color: '#7C3AED' },
  { packageName: 'com.discord', label: 'Discord', category: 'Messaging', color: '#4F46E5' },
  { packageName: 'org.telegram.messenger', label: 'Telegram', category: 'Messaging', color: '#0284C7' },
  { packageName: 'com.pinterest', label: 'Pinterest', category: 'Social', color: '#E11D48' },
  { packageName: 'com.linkedin.android', label: 'LinkedIn', category: 'Social', color: '#0369A1' },
  { packageName: 'com.supercell.clashroyale', label: 'Clash Royale', category: 'Games', color: '#2563EB' },
  { packageName: 'com.pubg.imobile', label: 'PUBG Mobile', category: 'Games', color: '#B45309' },
  { packageName: 'com.android.chrome', label: 'Chrome', category: 'Browser', color: '#059669' },
  { packageName: 'com.android.settings', label: 'Settings', category: 'Other', color: '#475569', protected: true },
  { packageName: 'com.android.dialer', label: 'Phone / Emergency', category: 'Other', color: '#16A34A', protected: true },
];
