/*
 * Pure colour maths ported from Tonal.kt.
 * Tones are CIE L*, so the contrast between two tones is predictable for every accent.
 * Colours are 0xRRGGBB integers.
 */

export enum ThemeMode {
  LIGHT = 'LIGHT',
  DARK = 'DARK',
  AMOLED = 'AMOLED',
  SYSTEM = 'SYSTEM',
}

export const THEME_MODE_LABELS: Record<ThemeMode, string> = {
  [ThemeMode.LIGHT]: 'Light',
  [ThemeMode.DARK]: 'Dark',
  [ThemeMode.AMOLED]: 'AMOLED',
  [ThemeMode.SYSTEM]: 'Follow system',
};

export const THEME_MODES: ThemeMode[] = [
  ThemeMode.LIGHT,
  ThemeMode.DARK,
  ThemeMode.AMOLED,
  ThemeMode.SYSTEM,
];

export enum Accent {
  BLUE = 'BLUE',
  PURPLE = 'PURPLE',
  TEAL = 'TEAL',
  GREEN = 'GREEN',
  GOLD = 'GOLD',
  ORANGE = 'ORANGE',
  RED = 'RED',
  PINK = 'PINK',
  INDIGO = 'INDIGO',
  CYAN = 'CYAN',
}

export interface AccentDef {
  id: Accent;
  label: string;
  seed: number;
}

export const ACCENTS: AccentDef[] = [
  { id: Accent.BLUE, label: 'Cobalt', seed: 0x2563eb },
  { id: Accent.INDIGO, label: 'Midnight Indigo', seed: 0x4338ca },
  { id: Accent.PURPLE, label: 'Iris Violet', seed: 0x6d28d9 },
  { id: Accent.CYAN, label: 'Ocean Slate', seed: 0x0369a1 },
  { id: Accent.TEAL, label: 'Pine Teal', seed: 0x0f766e },
  { id: Accent.GREEN, label: 'Emerald', seed: 0x15803d },
  { id: Accent.GOLD, label: 'Bronze Gold', seed: 0xb45309 },
  { id: Accent.ORANGE, label: 'Terracotta', seed: 0xc2410c },
  { id: Accent.RED, label: 'Crimson', seed: 0xb91c1c },
  { id: Accent.PINK, label: 'Rosewood', seed: 0xbe123c },
];

export const ACCENT_MAP: Record<Accent, AccentDef> = ACCENTS.reduce(
  (acc, item) => {
    acc[item.id] = item;
    return acc;
  },
  {} as Record<Accent, AccentDef>
);

function linear(c: number): number {
  const s = c / 255.0;
  return s <= 0.04045 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
}

function encode(v: number): number {
  const s = v <= 0.0031308 ? v * 12.92 : 1.055 * Math.pow(v, 1 / 2.4) - 0.055;
  return Math.min(255, Math.max(0, Math.round(s * 255)));
}

export function luminance(rgb: number): number {
  return (
    0.2126 * linear((rgb >> 16) & 255) +
    0.7152 * linear((rgb >> 8) & 255) +
    0.0722 * linear(rgb & 255)
  );
}

export function contrast(a: number, b: number): number {
  const x = luminance(a) + 0.05;
  const y = luminance(b) + 0.05;
  return x > y ? x / y : y / x;
}

export function hexOf(rgb: number): string {
  return '#' + (rgb & 0xffffff).toString(16).padStart(6, '0');
}

export function lerpRgb(a: number, b: number, t: number): number {
  const ar = (a >> 16) & 255;
  const ag = (a >> 8) & 255;
  const ab = a & 255;
  const br = (b >> 16) & 255;
  const bg = (b >> 8) & 255;
  const bb = b & 255;
  const r = Math.round(ar + (br - ar) * t);
  const g = Math.round(ag + (bg - ag) * t);
  const bl = Math.round(ab + (bb - ab) * t);
  return (r << 16) | (g << 8) | bl;
}

function hueAndChroma(rgb: number): [number, number] {
  const r = linear((rgb >> 16) & 255);
  const g = linear((rgb >> 8) & 255);
  const b = linear(rgb & 255);
  const f = (t: number) => (t > 0.008856 ? Math.cbrt(t) : 7.787 * t + 16.0 / 116);
  const fx = f((0.4124 * r + 0.3576 * g + 0.1805 * b) / 0.95047);
  const fy = f(0.2126 * r + 0.7152 * g + 0.0722 * b);
  const fz = f((0.0193 * r + 0.1192 * g + 0.9505 * b) / 1.08883);
  const a = 500 * (fx - fy);
  const bb = 200 * (fy - fz);
  return [Math.atan2(bb, a), Math.hypot(a, bb)];
}

export function tone(hue: number, chroma: number, l: number): number {
  let c = chroma;
  const inv = (t: number) => (t * t * t > 0.008856 ? t * t * t : (t - 16.0 / 116) / 7.787);
  while (true) {
    const fy = (l + 16) / 116;
    const fx = fy + (c * Math.cos(hue)) / 500;
    const fz = fy - (c * Math.sin(hue)) / 200;
    const x = 0.95047 * inv(fx);
    const y = inv(fy);
    const z = 1.08883 * inv(fz);
    const r = 3.2406 * x - 1.5372 * y - 0.4986 * z;
    const g = -0.9689 * x + 1.8758 * y + 0.0415 * z;
    const b = 0.0557 * x - 0.204 * y + 1.057 * z;
    const inGamut =
      r >= -0.001 && r <= 1.001 && g >= -0.001 && g <= 1.001 && b >= -0.001 && b <= 1.001;
    if (inGamut || c <= 0.5) {
      const rr = encode(Math.min(1, Math.max(0, r)));
      const gg = encode(Math.min(1, Math.max(0, g)));
      const bb = encode(Math.min(1, Math.max(0, b)));
      return (rr << 16) | (gg << 8) | bb;
    }
    c -= 1.0;
  }
}

export interface Roles {
  primary: number;
  onPrimary: number;
  primaryContainer: number;
  onPrimaryContainer: number;
  secondary: number;
  onSecondary: number;
  secondaryContainer: number;
  onSecondaryContainer: number;
  tertiary: number;
  onTertiary: number;
  tertiaryContainer: number;
  onTertiaryContainer: number;
  surface: number;
  onSurface: number;
  surfaceVariant: number;
  onSurfaceVariant: number;
  lowest: number;
  low: number;
  container: number;
  high: number;
  highest: number;
  outline: number;
  outlineVariant: number;
  inverseSurface: number;
  inverseOnSurface: number;
  inversePrimary: number;
}

export function rolesFor(accent: Accent, dark: boolean, amoled: boolean): Roles {
  const [h, c] = hueAndChroma(ACCENT_MAP[accent].seed);
  const p = (l: number) => tone(h, c, l);
  const s = (l: number) => tone(h, Math.min(c, 24.0), l);
  const t = (l: number) => tone(h - 0.48, Math.min(c, 48.0), l);
  const n = (l: number) => tone(h, 4.0, l);
  const nv = (l: number) => tone(h, 9.0, l);

  if (!dark) {
    return {
      primary: p(40),
      onPrimary: p(100),
      primaryContainer: p(90),
      onPrimaryContainer: p(10),
      secondary: s(40),
      onSecondary: s(100),
      secondaryContainer: s(90),
      onSecondaryContainer: s(10),
      tertiary: t(40),
      onTertiary: t(100),
      tertiaryContainer: t(90),
      onTertiaryContainer: t(10),
      surface: n(98),
      onSurface: n(10),
      surfaceVariant: nv(90),
      onSurfaceVariant: nv(30),
      lowest: n(100),
      low: n(96),
      container: n(94),
      high: n(92),
      highest: n(90),
      outline: nv(48),
      outlineVariant: nv(80),
      inverseSurface: n(20),
      inverseOnSurface: n(95),
      inversePrimary: p(80),
    };
  }

  return {
    primary: p(80),
    onPrimary: p(15),
    primaryContainer: p(30),
    onPrimaryContainer: p(92),
    secondary: s(80),
    onSecondary: s(15),
    secondaryContainer: s(30),
    onSecondaryContainer: s(92),
    tertiary: t(80),
    onTertiary: t(15),
    tertiaryContainer: t(30),
    onTertiaryContainer: t(92),
    surface: amoled ? 0 : n(6),
    onSurface: n(92),
    surfaceVariant: nv(amoled ? 18 : 30),
    onSurfaceVariant: nv(82),
    lowest: amoled ? 0 : n(4),
    low: amoled ? n(4) : n(10),
    container: amoled ? n(7) : n(12),
    high: amoled ? n(10) : n(17),
    highest: amoled ? n(13) : n(22),
    outline: nv(60),
    outlineVariant: nv(30),
    inverseSurface: n(90),
    inverseOnSurface: n(20),
    inversePrimary: p(40),
  };
}

export interface ThemeInfo {
  dark: boolean;
  amoled: boolean;
  accent: Accent;
  roles: Roles;
}

export function applyRolesToDocument(roles: Roles, dark: boolean): void {
  const root = document.documentElement;
  root.style.setProperty('--bm-primary', hexOf(roles.primary));
  root.style.setProperty('--bm-on-primary', hexOf(roles.onPrimary));
  root.style.setProperty('--bm-primary-container', hexOf(roles.primaryContainer));
  root.style.setProperty('--bm-on-primary-container', hexOf(roles.onPrimaryContainer));
  root.style.setProperty('--bm-secondary', hexOf(roles.secondary));
  root.style.setProperty('--bm-on-secondary', hexOf(roles.onSecondary));
  root.style.setProperty('--bm-secondary-container', hexOf(roles.secondaryContainer));
  root.style.setProperty('--bm-on-secondary-container', hexOf(roles.onSecondaryContainer));
  root.style.setProperty('--bm-tertiary', hexOf(roles.tertiary));
  root.style.setProperty('--bm-on-tertiary', hexOf(roles.onTertiary));
  root.style.setProperty('--bm-tertiary-container', hexOf(roles.tertiaryContainer));
  root.style.setProperty('--bm-on-tertiary-container', hexOf(roles.onTertiaryContainer));
  root.style.setProperty('--bm-surface', hexOf(roles.surface));
  root.style.setProperty('--bm-on-surface', hexOf(roles.onSurface));
  root.style.setProperty('--bm-surface-variant', hexOf(roles.surfaceVariant));
  root.style.setProperty('--bm-on-surface-variant', hexOf(roles.onSurfaceVariant));
  root.style.setProperty('--bm-lowest', hexOf(roles.lowest));
  root.style.setProperty('--bm-low', hexOf(roles.low));
  root.style.setProperty('--bm-container', hexOf(roles.container));
  root.style.setProperty('--bm-high', hexOf(roles.high));
  root.style.setProperty('--bm-highest', hexOf(roles.highest));
  root.style.setProperty('--bm-outline', hexOf(roles.outline));
  root.style.setProperty('--bm-outline-variant', hexOf(roles.outlineVariant));
  root.style.setProperty('--bm-inverse-surface', hexOf(roles.inverseSurface));
  root.style.setProperty('--bm-inverse-on-surface', hexOf(roles.inverseOnSurface));
  root.style.setProperty('--bm-inverse-primary', hexOf(roles.inversePrimary));
  root.style.setProperty('--bm-error', dark ? '#ffb4ab' : '#ba1a1a');
  root.style.colorScheme = dark ? 'dark' : 'light';
}
