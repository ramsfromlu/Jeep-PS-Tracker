/**
 * Single source of truth for the mobile design system.
 * `theme.ts` re-exports these values so existing imports keep working.
 * All screen/component styling must read from these tokens.
 */

export type ThemeMode = 'system' | 'light' | 'dark';
export type ColorScheme = 'light' | 'dark';

export interface Palette {
  bg: string;
  bgElevated: string;
  surface: string;
  surfaceAlt: string;
  surfaceMuted: string;
  text: string;
  textMuted: string;
  textFaint: string;
  border: string;
  borderStrong: string;
  primary: string;
  primaryText: string;
  primarySoft: string;
  accent: string;
  danger: string;
  dangerSoft: string;
  dangerText: string;
  success: string;
  successSoft: string;
  successText: string;
  warning: string;
  warningSoft: string;
  info: string;
  infoSoft: string;
  orange: string;
  orangeSoft: string;
  overlay: string;
  shadow: string;
  mapFilter: string;
}

export const lightPalette: Palette = {
  bg: '#F4F7FB',
  bgElevated: '#FFFFFF',
  surface: '#FFFFFF',
  surfaceAlt: '#EEF3FA',
  surfaceMuted: '#E7EDF6',
  text: '#17233B',
  textMuted: '#5B6B84',
  textFaint: '#7D8CA3',
  border: '#DCE4F0',
  borderStrong: '#C4D1E4',
  primary: '#2563EB',
  primaryText: '#FFFFFF',
  primarySoft: '#E5EDFF',
  accent: '#1E3A6E',
  danger: '#DC2626',
  dangerSoft: '#FEE2E2',
  dangerText: '#FFFFFF',
  success: '#15803D',
  successSoft: '#DCFCE7',
  successText: '#FFFFFF',
  warning: '#B45309',
  warningSoft: '#FEF3C7',
  info: '#1D4ED8',
  infoSoft: '#DBEAFE',
  orange: '#C2410C',
  orangeSoft: '#FFEDD5',
  overlay: 'rgba(12, 24, 44, 0.48)',
  shadow: '#17233B',
  mapFilter: 'none',
};

export const darkPalette: Palette = {
  bg: '#0B1324',
  bgElevated: '#111C31',
  surface: '#111C31',
  surfaceAlt: '#17243C',
  surfaceMuted: '#1D2C47',
  text: '#EAF1FB',
  textMuted: '#A9B8D0',
  textFaint: '#8496B2',
  border: '#283A57',
  borderStrong: '#3A4E6D',
  primary: '#60A5FA',
  primaryText: '#0B1324',
  primarySoft: '#17305A',
  accent: '#93C5FD',
  danger: '#F87171',
  dangerSoft: '#3B1418',
  dangerText: '#0B1324',
  success: '#4ADE80',
  successSoft: '#10331F',
  successText: '#0B1324',
  warning: '#FBBF24',
  warningSoft: '#3A2C0B',
  info: '#7DD3FC',
  infoSoft: '#12233F',
  orange: '#FB923C',
  orangeSoft: '#3B2412',
  overlay: 'rgba(3, 8, 18, 0.72)',
  shadow: '#000000',
  mapFilter: 'invert(0.92) hue-rotate(180deg) brightness(0.92) contrast(0.88)',
};

export const palettes: Record<ColorScheme, Palette> = {
  light: lightPalette,
  dark: darkPalette,
};

export const radii = {
  xs: 6,
  sm: 10,
  md: 16,
  lg: 20,
  xl: 28,
  pill: 999,
} as const;

export const spacing = {
  xxs: 2,
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 22,
  xxl: 32,
} as const;

export const fontSizes = {
  xs: 12,
  sm: 14,
  md: 16,
  lg: 18,
  xl: 22,
  xxl: 28,
  display: 36,
} as const;

/** Shared with driver screens: every primary control must be at least 48dp. */
export const mobileTokens = {
  minTouchTarget: 48,
  radius: radii,
  spacing,
  status: {
    onRoute: 'green',
    full: 'red',
    onBreak: 'amber',
    offline: 'slate',
    inProgress: 'orange',
    completed: 'green',
  },
} as const;

const ON_LIGHT = '#FFFFFF';
const ON_DARK = '#0B1324';

/** Pick a readable text color for arbitrary route colors supplied by the API. */
export function contrastText(background: string | null | undefined): string {
  const hex = (background ?? '').trim().replace(/^#/, '');
  if (!/^[0-9a-f]{6}$/i.test(hex)) return ON_LIGHT;
  const channel = (offset: number) => parseInt(hex.slice(offset, offset + 2), 16) / 255;
  const linear = (value: number) =>
    value <= 0.03928 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
  const luminance =
    0.2126 * linear(channel(0)) + 0.7152 * linear(channel(2)) + 0.0722 * linear(channel(4));
  return luminance > 0.4 ? ON_DARK : ON_LIGHT;
}

/** Soft diffuse elevation used by cards and floating map panels. */
export function cardShadow(shadowColor: string) {
  return {
    shadowColor,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.1,
    shadowRadius: 18,
    elevation: 4,
  };
}
