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
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  info: string;
  infoSoft: string;
  overlay: string;
  shadow: string;
  mapFilter: string;
}

export const lightPalette: Palette = {
  bg: '#f3f6f9',
  bgElevated: '#ffffff',
  surface: '#ffffff',
  surfaceAlt: '#eef3f7',
  surfaceMuted: '#e5ecf2',
  text: '#0c1a2a',
  textMuted: '#52657a',
  textFaint: '#7d8da0',
  border: '#dde6ee',
  borderStrong: '#c5d2de',
  primary: '#0d9488',
  primaryText: '#ffffff',
  primarySoft: '#d5f5f0',
  accent: '#eab308',
  danger: '#dc2626',
  dangerSoft: '#fee2e2',
  success: '#15803d',
  successSoft: '#dcfce7',
  warning: '#b45309',
  warningSoft: '#fef3c7',
  info: '#1d4ed8',
  infoSoft: '#dbeafe',
  overlay: 'rgba(9, 20, 33, 0.45)',
  shadow: '#0c1a2a',
  mapFilter: 'none',
};

export const darkPalette: Palette = {
  bg: '#070f1b',
  bgElevated: '#0d1827',
  surface: '#101d2f',
  surfaceAlt: '#16253a',
  surfaceMuted: '#1c2d44',
  text: '#e8f0f8',
  textMuted: '#9bacc0',
  textFaint: '#71839a',
  border: '#22334a',
  borderStrong: '#2f4460',
  primary: '#2dd4bf',
  primaryText: '#04211f',
  primarySoft: '#0f3d3a',
  accent: '#fbbf24',
  danger: '#f87171',
  dangerSoft: '#3b1418',
  success: '#4ade80',
  successSoft: '#10331f',
  warning: '#fbbf24',
  warningSoft: '#3a2c0b',
  info: '#60a5fa',
  infoSoft: '#12233f',
  overlay: 'rgba(3, 8, 16, 0.68)',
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
  md: 14,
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
  xs: 11,
  sm: 13,
  md: 15,
  lg: 17,
  xl: 21,
  xxl: 27,
  display: 34,
} as const;


