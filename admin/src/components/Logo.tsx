import type { CSSProperties, ReactNode } from 'react';
import { useTheme } from '../theme/ThemeProvider';

type LogoVariant = 'full' | 'icon';
type LogoTone = 'auto' | 'dark' | 'light';

interface LogoProps {
  variant?: LogoVariant;
  tone?: LogoTone;
  size?: number;
  alt?: string;
  className?: string;
  style?: CSSProperties;
  decorative?: boolean;
}

const aspect: Record<LogoVariant, number> = {
  full: 8530 / 8530, // source is square; artwork is centred inside it
  icon: 1,
};

const files: Record<LogoVariant, Record<'dark' | 'light', string>> = {
  full: { dark: '/brand/logo-full-white.svg', light: '/brand/logo-full.svg' },
  icon: { dark: '/brand/logo-icon-white.svg', light: '/brand/logo-icon.svg' },
};

export function Logo({
  variant = 'icon',
  tone = 'auto',
  size = 40,
  alt = 'Jeep PS Tracker logo',
  className,
  style,
  decorative = false,
}: LogoProps): ReactNode {
  const { scheme } = useTheme();
  const resolvedTone: 'dark' | 'light' =
    tone === 'auto' ? (scheme === 'dark' ? 'dark' : 'light') : tone;

  const src = files[variant][resolvedTone];
  const height = size;
  const width = Math.round(size * aspect[variant]);

  return (
    <img
      src={src}
      alt={decorative ? '' : alt}
      aria-hidden={decorative ? true : undefined}
      width={width}
      height={height}
      draggable={false}
      className={className}
      style={{ width, height, objectFit: 'contain', ...style }}
    />
  );
}
