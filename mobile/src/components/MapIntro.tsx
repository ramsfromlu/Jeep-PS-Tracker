import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useI18n } from '../i18n';
import { useTheme } from '../theme/ThemeProvider';
import { fontSizes, mobileTokens, radii, spacing } from '../theme/theme';
import { AppText, Button, ModalSheet } from './ui';
import { Logo } from './Logo';

const STEPS = [
  { title: 'map.intro1Title', body: 'map.intro1Body', icon: 'map-outline' },
  { title: 'map.intro2Title', body: 'map.intro2Body', icon: 'git-network-outline' },
  { title: 'map.intro3Title', body: 'map.intro3Body', icon: 'location-outline' },
] as const;

export function MapIntro({
  visible,
  step,
  onStepChange,
  onSkip,
  onEnableLocation,
}: {
  visible: boolean;
  step: number;
  onStepChange: (step: number) => void;
  onSkip: () => void;
  onEnableLocation: () => void;
}) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const current = STEPS[step] ?? STEPS[0];
  const last = step === STEPS.length - 1;

  return (
    <ModalSheet
      visible={visible}
      onClose={onSkip}
      title={t(current.title)}
    >
      <View style={{ alignItems: 'center', gap: spacing.xs, paddingVertical: spacing.sm }}>
        <Logo variant="icon" tone="auto" size={44} decorative />
      </View>
      <View style={{ alignItems: 'center', gap: spacing.md, paddingVertical: spacing.md }}>
        <View
          style={{
            width: mobileTokens.minTouchTarget + spacing.xl,
            height: mobileTokens.minTouchTarget + spacing.xl,
            borderRadius: radii.xl,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name={current.icon} size={fontSizes.xxl} color={colors.primary} />
        </View>
        <AppText variant="caption" color={colors.textMuted} style={{ textAlign: 'center' }}>
          {t(current.body)}
        </AppText>
        <View style={{ flexDirection: 'row', gap: spacing.xs }}>
          {STEPS.map((item, index) => (
            <View
              key={item.title}
              accessibilityRole="none"
              style={{
                width: index === step ? spacing.xl : spacing.sm,
                height: spacing.xs,
                borderRadius: radii.pill,
                backgroundColor: index === step ? colors.primary : colors.borderStrong,
              }}
            />
          ))}
        </View>
      </View>
      <View style={{ flexDirection: 'row', gap: spacing.sm }}>
        {step > 0 ? (
          <Button
            label={t('map.introBack')}
            variant="ghost"
            onPress={() => onStepChange(step - 1)}
            style={{ flex: 1 }}
          />
        ) : (
          <Button
            label={t('map.introSkip')}
            variant="ghost"
            onPress={onSkip}
            style={{ flex: 1 }}
          />
        )}
        <Button
          label={last ? t('map.introEnableLocation') : t('map.introNext')}
          icon={last ? 'locate-outline' : undefined}
          onPress={() => {
            if (last) onEnableLocation();
            else onStepChange(step + 1);
          }}
          style={{ flex: 1 }}
        />
      </View>
    </ModalSheet>
  );
}
