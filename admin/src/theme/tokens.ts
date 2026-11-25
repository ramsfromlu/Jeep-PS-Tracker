/** Single source of truth for the admin design system. Values are injected as CSS variables. */
export type ThemeMode = 'system' | 'light' | 'dark';
export type ThemeScheme = 'light' | 'dark';

export interface AdminTheme {
  canvas: string;
  surface: string;
  surfaceAlt: string;
  surfaceMuted: string;
  sidebarFrom: string;
  sidebarTo: string;
  sidebarActive: string;
  sidebarHover: string;
  sidebarText: string;
  sidebarTextStrong: string;
  sidebarBorder: string;
  text: string;
  textMuted: string;
  textFaint: string;
  border: string;
  borderStrong: string;
  primary: string;
  primaryHover: string;
  primarySoft: string;
  primaryText: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  danger: string;
  dangerSoft: string;
  info: string;
  infoSoft: string;
  slate: string;
  slateSoft: string;
  orange: string;
  orangeSoft: string;
  overlay: string;
  shadowSm: string;
  shadowMd: string;
  shadowLg: string;
  radiusSm: string;
  radiusMd: string;
  radiusLg: string;
  radiusPill: string;
  sidebarWidth: string;
  sidebarRailWidth: string;
  topbarHeight: string;
  contentMax: string;
  focusRing: string;
  motionFast: string;
  motionNormal: string;
  spaceXs: string;
  spaceSm: string;
  spaceMd: string;
  spaceLg: string;
  spaceXl: string;
  font: string;
}

export const adminThemes: Record<ThemeScheme, AdminTheme> = {
  light: {
    canvas: '#F4F7FB',
    surface: '#FFFFFF',
    surfaceAlt: '#EEF3FA',
    surfaceMuted: '#E7EDF6',
    sidebarFrom: '#243B7A',
    sidebarTo: '#1E3A6E',
    sidebarActive: '#162C5C',
    sidebarHover: '#2C4789',
    sidebarText: '#D8E3FA',
    sidebarTextStrong: '#FFFFFF',
    sidebarBorder: 'rgba(255, 255, 255, 0.14)',
    text: '#17233B',
    textMuted: '#5B6B84',
    textFaint: '#7D8CA3',
    border: '#DCE4F0',
    borderStrong: '#C4D1E4',
    primary: '#2563EB',
    primaryHover: '#1D4ED8',
    primarySoft: '#E5EDFF',
    primaryText: '#FFFFFF',
    success: '#15803D',
    successSoft: '#DCFCE7',
    warning: '#B45309',
    warningSoft: '#FEF3C7',
    danger: '#DC2626',
    dangerSoft: '#FEE2E2',
    info: '#1D4ED8',
    infoSoft: '#DBEAFE',
    slate: '#475569',
    slateSoft: '#E2E8F0',
    orange: '#C2410C',
    orangeSoft: '#FFEDD5',
    overlay: 'rgba(12, 24, 44, 0.48)',
    shadowSm: '0 1px 2px rgba(23, 35, 59, 0.06)',
    shadowMd: '0 8px 24px rgba(23, 35, 59, 0.08)',
    shadowLg: '0 18px 48px rgba(23, 35, 59, 0.14)',
    radiusSm: '10px',
    radiusMd: '16px',
    radiusLg: '20px',
    radiusPill: '999px',
    sidebarWidth: '248px',
    sidebarRailWidth: '76px',
    topbarHeight: '72px',
    contentMax: '1440px',
    focusRing: '0 0 0 3px color-mix(in srgb, var(--primary) 22%, transparent)',
    motionFast: '150ms',
    motionNormal: '220ms',
    spaceXs: '4px',
    spaceSm: '8px',
    spaceMd: '12px',
    spaceLg: '16px',
    spaceXl: '24px',
    font: "'Segoe UI', Inter, system-ui, -apple-system, 'Helvetica Neue', sans-serif",
  },
  dark: {
    canvas: '#0B1324',
    surface: '#111C31',
    surfaceAlt: '#17243C',
    surfaceMuted: '#1D2C47',
    sidebarFrom: '#1B2F60',
    sidebarTo: '#12234A',
    sidebarActive: '#0C1C3D',
    sidebarHover: '#233B72',
    sidebarText: '#C6D5F0',
    sidebarTextStrong: '#FFFFFF',
    sidebarBorder: 'rgba(255, 255, 255, 0.12)',
    text: '#EAF1FB',
    textMuted: '#A9B8D0',
    textFaint: '#8496B2',
    border: '#283A57',
    borderStrong: '#3A4E6D',
    primary: '#60A5FA',
    primaryHover: '#93C5FD',
    primarySoft: '#17305A',
    primaryText: '#0B1324',
    success: '#4ADE80',
    successSoft: '#10331F',
    warning: '#FBBF24',
    warningSoft: '#3A2C0B',
    danger: '#F87171',
    dangerSoft: '#3B1418',
    info: '#7DD3FC',
    infoSoft: '#12233F',
    slate: '#94A3B8',
    slateSoft: '#25344A',
    orange: '#FB923C',
    orangeSoft: '#3B2412',
    overlay: 'rgba(3, 8, 18, 0.72)',
    shadowSm: '0 1px 2px rgba(0, 0, 0, 0.3)',
    shadowMd: '0 8px 24px rgba(0, 0, 0, 0.34)',
    shadowLg: '0 18px 48px rgba(0, 0, 0, 0.46)',
    radiusSm: '10px',
    radiusMd: '16px',
    radiusLg: '20px',
    radiusPill: '999px',
    sidebarWidth: '248px',
    sidebarRailWidth: '76px',
    topbarHeight: '72px',
    contentMax: '1440px',
    focusRing: '0 0 0 3px color-mix(in srgb, var(--primary) 28%, transparent)',
    motionFast: '150ms',
    motionNormal: '220ms',
    spaceXs: '4px',
    spaceSm: '8px',
    spaceMd: '12px',
    spaceLg: '16px',
    spaceXl: '24px',
    font: "'Segoe UI', Inter, system-ui, -apple-system, 'Helvetica Neue', sans-serif",
  },
};

/** Convert camelCase token names into CSS custom properties (e.g. sidebarFrom -> --sidebar-from). */
export function themeToCssVars(theme: AdminTheme): Record<string, string> {
  const variables: Record<string, string> = {};
  for (const [key, value] of Object.entries(theme)) {
    variables[`--${key.replace(/[A-Z]/g, (char) => `-${char.toLowerCase()}`)}`] = value;
  }
  return variables;
}
