import { Image, type ImageStyle, type StyleProp } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';

const images = {
  full: {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    light: require('../../assets/brand/logo-full-black.png'),
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    dark: require('../../assets/brand/logo-full-white.png'),
  },
  icon: {
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    light: require('../../assets/brand/logo-icon-black.png'),
    // eslint-disable-next-line @typescript-eslint/no-require-imports
    dark: require('../../assets/brand/logo-icon-white.png'),
  },
} as const;

type LogoVariant = 'full' | 'icon';
type LogoTone = 'auto' | 'light' | 'dark' | 'onDark';

interface LogoProps {
  variant?: LogoVariant;
  tone?: LogoTone;
  size: number;
  alt?: string;
  decorative?: boolean;
  style?: StyleProp<ImageStyle>;
}

export function Logo({
  variant = 'icon',
  tone = 'auto',
  size,
  alt = 'Jeep PS Tracker logo',
  decorative = false,
  style,
}: LogoProps) {
  const { scheme } = useTheme();
  const resolvedTone: 'light' | 'dark' =
    tone === 'auto'
      ? scheme === 'dark'
        ? 'dark'
        : 'light'
      : tone === 'onDark'
        ? 'dark'
        : tone;

  return (
    <Image
      source={images[variant][resolvedTone]}
      accessibilityLabel={decorative ? undefined : alt}
      accessibilityRole={decorative ? 'none' : 'image'}
      accessibilityElementsHidden={decorative}
      importantForAccessibility={decorative ? 'no' : 'auto'}
      style={[{ width: size, height: size }, style]}
      resizeMode="contain"
    />
  );
}
