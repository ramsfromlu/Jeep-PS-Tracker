import { Pressable, View, type StyleProp, type ViewStyle } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useTheme } from '../theme/ThemeProvider';
import { contrastText, mobileTokens, radii, spacing } from '../theme/theme';
import { useI18n } from '../i18n';
import { AppText, IconButton } from './ui';
import { Logo } from './Logo';
import type { ReactNode } from 'react';

export function ScreenHeader({
  title,
  subtitle,
  onBack,
  right,
  style,
  borderless = false,
  logo = false,
}: {
  title: string;
  subtitle?: string;
  onBack?: () => void;
  right?: ReactNode;
  style?: StyleProp<ViewStyle>;
  borderless?: boolean;
  logo?: boolean;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <View
      style={[
        {
          flexDirection: 'row',
          alignItems: 'center',
          gap: spacing.sm,
          paddingHorizontal: spacing.lg,
          paddingVertical: spacing.md,
          borderBottomWidth: borderless ? 0 : 1,
          borderBottomColor: colors.border,
          backgroundColor: colors.bg,
        },
        style,
      ]}
    >
      {onBack ? (
        <IconButton
          icon="chevron-back"
          onPress={onBack}
          label={t('common.back')}
          size={24}
          style={{ marginLeft: -6 }}
        />
      ) : null}
      {logo ? <Logo variant="icon" tone="auto" size={24} decorative /> : null}
      <View style={{ flex: 1 }}>
        <AppText variant="heading" numberOfLines={1} weight="800">
          {title}
        </AppText>
        {subtitle ? (
          <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
            {subtitle}
          </AppText>
        ) : null}
      </View>
      {right ?? null}
    </View>
  );
}

export function BellButton({ onPress, count = 0 }: { onPress: () => void; count?: number }) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={t('common.notifications')}
      onPress={onPress}
      hitSlop={8}
      style={{
        width: mobileTokens.minTouchTarget,
        height: mobileTokens.minTouchTarget,
        borderRadius: radii.md,
        backgroundColor: colors.surfaceAlt,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Ionicons name="notifications-outline" size={21} color={colors.text} />
      {count > 0 ? (
        <View
          style={{
            position: 'absolute',
            top: 5,
            right: 5,
            minWidth: 14,
            height: 14,
            paddingHorizontal: 3,
            borderRadius: 7,
            backgroundColor: colors.danger,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <AppText variant="tiny" color={colors.dangerText} style={{ fontSize: 9, lineHeight: 12 }}>
            {count > 9 ? '9+' : count}
          </AppText>
        </View>
      ) : null}
    </Pressable>
  );
}

export function RoutePill({ code, color }: { code: string; color?: string | null }) {
  const { colors } = useTheme();
  const background = color ?? colors.primary;
  return (
    <View
      style={{
        paddingHorizontal: 8,
        paddingVertical: 2,
        borderRadius: radii.sm,
        backgroundColor: background,
      }}
    >
      <AppText variant="tiny" color={contrastText(background)} weight="800">
        {code}
      </AppText>
    </View>
  );
}


