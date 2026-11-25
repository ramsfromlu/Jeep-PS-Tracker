import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text as NativeText,
  TextInput,
  View,
  type RefreshControlProps,
  type StyleProp,
  type TextInputProps,
  type TextStyle,
  type ViewStyle,
} from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactElement, ReactNode } from 'react';
import { useTheme } from '../theme/ThemeProvider';
import { cardShadow, fontSizes, mobileTokens, radii, spacing } from '../theme/theme';
import { useI18n } from '../i18n';
import { statusKey, statusTone } from '../lib/format';
import { contrastText } from '../theme/theme';
import { useReducedMotion } from '../hooks/useReducedMotion';

type IconName = ComponentProps<typeof Ionicons>['name'];
type TextVariant = 'display' | 'title' | 'heading' | 'body' | 'label' | 'caption' | 'tiny';

const textSizes: Record<TextVariant, number> = {
  display: fontSizes.display,
  title: fontSizes.xxl,
  heading: fontSizes.xl,
  body: fontSizes.md,
  label: fontSizes.sm,
  caption: fontSizes.sm,
  tiny: fontSizes.xs,
};

const textWeights: Record<TextVariant, TextStyle['fontWeight']> = {
  display: '800',
  title: '800',
  heading: '700',
  body: '400',
  label: '600',
  caption: '500',
  tiny: '600',
};

export function AppText({
  children,
  variant = 'body',
  weight,
  color,
  style,
  numberOfLines,
  onPress,
}: {
  children: ReactNode;
  variant?: TextVariant;
  weight?: TextStyle['fontWeight'];
  color?: string;
  style?: StyleProp<TextStyle>;
  numberOfLines?: number;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  return (
    <NativeText
      numberOfLines={numberOfLines}
      onPress={onPress}
      style={[
        {
          fontSize: textSizes[variant],
          fontWeight: weight ?? textWeights[variant],
          color: color ?? colors.text,
        },
        style,
      ]}
    >
      {children}
    </NativeText>
  );
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'md',
  icon,
  loading = false,
  disabled = false,
  full = false,
  style,
}: {
  label: string;
  onPress: () => void;
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger' | 'success';
  size?: 'md' | 'sm' | 'lg';
  icon?: IconName;
  loading?: boolean;
  disabled?: boolean;
  full?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const isDisabled = disabled || loading;

  const background =
    variant === 'primary'
      ? colors.primary
      : variant === 'secondary'
        ? colors.surfaceAlt
        : variant === 'danger'
          ? colors.danger
          : variant === 'success'
            ? colors.success
            : 'transparent';
  const textColor =
    variant === 'primary'
      ? colors.primaryText
      : variant === 'danger'
        ? colors.dangerText
        : variant === 'success'
          ? colors.successText
          : variant === 'secondary'
          ? colors.text
          : colors.primary;
  const paddingVertical = size === 'sm' ? 9 : size === 'lg' ? 16 : 13;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      disabled={isDisabled}
      style={({ pressed }) => [
        {
          backgroundColor: background,
          paddingVertical,
          paddingHorizontal: size === 'sm' ? 12 : 18,
          borderRadius: radii.md,
          borderWidth: variant === 'ghost' ? 1 : 0,
          borderColor: colors.border,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: isDisabled ? 0.55 : pressed ? 0.82 : 1,
          alignSelf: full ? 'stretch' : 'auto',
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator size="small" color={textColor} />
      ) : icon ? (
        <Ionicons name={icon} size={size === 'sm' ? 16 : 19} color={textColor} />
      ) : null}
      <NativeText style={{ color: textColor, fontWeight: '700', fontSize: size === 'sm' ? 13 : 15 }}>
        {loading ? t('common.loading') : label}
      </NativeText>
    </Pressable>
  );
}

export function IconButton({
  icon,
  onPress,
  label,
  color,
  size = 22,
  style,
}: {
  icon: IconName;
  onPress: () => void;
  label: string;
  color?: string;
  size?: number;
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      hitSlop={8}
      onPress={onPress}
      style={({ pressed }) => [
        {
          width: mobileTokens.minTouchTarget,
          height: mobileTokens.minTouchTarget,
          borderRadius: radii.md,
          alignItems: 'center',
          justifyContent: 'center',
          backgroundColor: pressed ? colors.surfaceAlt : 'transparent',
        },
        style,
      ]}
    >
      <Ionicons name={icon} size={size} color={color ?? colors.text} />
    </Pressable>
  );
}

export function Screen({
  children,
  edges = ['top', 'left', 'right'],
  style,
}: {
  children: ReactNode;
  edges?: Edge[];
  style?: StyleProp<ViewStyle>;
}) {
  const { colors } = useTheme();
  return (
    <SafeAreaView edges={edges} style={[{ flex: 1, backgroundColor: colors.bg }, style]}>
      {children}
    </SafeAreaView>
  );
}

export function ScrollScreen({
  children,
  refreshControl,
  contentStyle,
  keyboardShouldPersistTaps,
}: {
  children: ReactNode;
  refreshControl?: ReactElement<RefreshControlProps>;
  contentStyle?: StyleProp<ViewStyle>;
  keyboardShouldPersistTaps?: 'always' | 'never' | 'handled';
}) {
  return (
    <ScrollView
      refreshControl={refreshControl}
      contentContainerStyle={[
        { padding: spacing.lg, paddingBottom: mobileTokens.minTouchTarget, gap: spacing.md },
        contentStyle,
      ]}
      keyboardShouldPersistTaps={keyboardShouldPersistTaps ?? 'handled'}
      showsVerticalScrollIndicator={false}
    >
      {children}
    </ScrollView>
  );
}

export function Card({
  children,
  style,
  onPress,
  accessibilityLiveRegion,
}: {
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  onPress?: () => void;
  accessibilityLiveRegion?: 'none' | 'polite' | 'assertive';
}) {
  const { colors } = useTheme();
  const content = (
    <View
      accessibilityLiveRegion={accessibilityLiveRegion}
      style={[
        {
          backgroundColor: colors.surface,
          borderRadius: radii.lg,
          borderWidth: StyleSheet.hairlineWidth,
          borderColor: colors.border,
          padding: spacing.lg,
          gap: spacing.sm,
          ...cardShadow(colors.shadow),
        },
        style,
      ]}
    >
      {children}
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      style={({ pressed }) => ({ opacity: pressed ? 0.88 : 1 })}
    >
      {content}
    </Pressable>
  );
}

export function Input({
  label,
  error,
  hint,
  leftIcon,
  style,
  ...props
}: TextInputProps & {
  label?: string;
  error?: string | null;
  hint?: string;
  leftIcon?: IconName;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {label ? (
        <AppText variant="label" color={colors.textMuted}>
          {label}
        </AppText>
      ) : null}
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'center',
          gap: 8,
          backgroundColor: colors.surface,
          borderWidth: 1,
          borderColor: error ? colors.danger : colors.border,
          borderRadius: radii.md,
          paddingHorizontal: spacing.md,
        }}
      >
        {leftIcon ? <Ionicons name={leftIcon} size={18} color={colors.textFaint} /> : null}
        <TextInput
          {...props}
          placeholderTextColor={colors.textFaint}
          style={[
            {
              flex: 1,
              color: colors.text,
              paddingVertical: 12,
              fontSize: fontSizes.md,
            },
            style,
          ]}
        />
      </View>
      {error ? (
        <AppText variant="caption" color={colors.danger}>
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" color={colors.textFaint}>
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

export type Tone = 'teal' | 'green' | 'amber' | 'red' | 'slate' | 'blue' | 'orange';

export function Badge({
  label,
  tone = 'slate',
  icon,
}: {
  label: string;
  tone?: Tone;
  icon?: IconName;
}) {
  const { colors } = useTheme();
  const tones: Record<Tone, { bg: string; fg: string }> = {
    teal: { bg: colors.primarySoft, fg: colors.primary },
    green: { bg: colors.successSoft, fg: colors.success },
    amber: { bg: colors.warningSoft, fg: colors.warning },
    red: { bg: colors.dangerSoft, fg: colors.danger },
    slate: { bg: colors.surfaceMuted, fg: colors.textMuted },
    blue: { bg: colors.infoSoft, fg: colors.info },
    orange: { bg: colors.orangeSoft, fg: colors.orange },
  };
  const palette = tones[tone];
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        alignSelf: 'flex-start',
        gap: 4,
        backgroundColor: palette.bg,
        paddingHorizontal: 9,
        paddingVertical: 4,
        borderRadius: radii.pill,
      }}
    >
      {icon ? <Ionicons name={icon} size={12} color={palette.fg} /> : null}
      <NativeText style={{ color: palette.fg, fontSize: fontSizes.xs, fontWeight: '700' }}>
        {label}
      </NativeText>
    </View>
  );
}

export function Avatar({ name, size = 42 }: { name: string; size?: number }) {
  const { colors } = useTheme();
  const parts = name.trim().split(/\s+/).slice(0, 2);
  const initials = parts.map((part) => part[0]?.toUpperCase() ?? '').join('');
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: size / 2,
        backgroundColor: colors.primarySoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <NativeText style={{ color: colors.primary, fontWeight: '800', fontSize: size * 0.36 }}>
        {initials || '?'}
      </NativeText>
    </View>
  );
}

export function Spinner({ label }: { label?: string }) {
  const { colors } = useTheme();
  return (
    <View style={{ padding: spacing.xxl, alignItems: 'center', gap: spacing.sm }}>
      <ActivityIndicator color={colors.primary} />
      {label ? (
        <AppText variant="caption" color={colors.textMuted}>
          {label}
        </AppText>
      ) : null}
    </View>
  );
}

export function ErrorBanner({
  message,
  onRetry,
}: {
  message: string;
  onRetry?: () => void;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <View
      style={{
        backgroundColor: colors.dangerSoft,
        borderRadius: radii.md,
        padding: spacing.md,
        flexDirection: 'row',
        alignItems: 'center',
        gap: spacing.sm,
      }}
    >
      <Ionicons name="alert-circle" size={18} color={colors.danger} />
      <AppText variant="caption" color={colors.danger} style={{ flex: 1 }}>
        {message}
      </AppText>
      {onRetry ? (
        <Pressable onPress={onRetry} hitSlop={6}>
          <AppText variant="caption" weight="700" color={colors.danger}>
            {t('common.retry')}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function EmptyState({
  icon = 'map-outline',
  title,
  body,
  actionLabel,
  onAction,
  tone = 'primary',
}: {
  icon?: IconName;
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  tone?: 'primary' | 'danger';
}) {
  const { colors } = useTheme();
  return (
    <View style={{ alignItems: 'center', paddingVertical: spacing.xxl, paddingHorizontal: spacing.lg, gap: spacing.sm }}>
      <View
        style={{
          width: 64,
          height: 64,
          borderRadius: 32,
          backgroundColor: tone === 'danger' ? colors.dangerSoft : colors.primarySoft,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Ionicons name={icon} size={30} color={tone === 'danger' ? colors.danger : colors.primary} />
      </View>
      <AppText variant="heading" style={{ textAlign: 'center', marginTop: 4 }}>
        {title}
      </AppText>
      {body ? (
        <AppText
          variant="body"
          color={colors.textMuted}
          style={{ textAlign: 'center', maxWidth: 340, lineHeight: 22 }}
        >
          {body}
        </AppText>
      ) : null}
      {actionLabel && onAction ? (
        <Button label={actionLabel} onPress={onAction} size="sm" style={{ marginTop: spacing.sm }} />
      ) : null}
    </View>
  );
}

export function SectionHeader({
  title,
  actionLabel,
  onAction,
  icon,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
  icon?: IconName;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginTop: spacing.sm,
      }}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
        {icon ? <Ionicons name={icon} size={16} color={colors.textMuted} /> : null}
        <AppText variant="heading">{title}</AppText>
      </View>
      {actionLabel && onAction ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <AppText variant="caption" weight="700" color={colors.primary}>
            {actionLabel}
          </AppText>
        </Pressable>
      ) : null}
    </View>
  );
}

export function Divider({ style }: { style?: StyleProp<ViewStyle> }) {
  const { colors } = useTheme();
  return <View style={[{ height: StyleSheet.hairlineWidth, backgroundColor: colors.border }, style]} />;
}

export function Segmented<T extends string>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string; icon?: IconName }[];
  value: T;
  onChange: (value: T) => void;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        flexDirection: 'row',
        backgroundColor: colors.surfaceAlt,
        borderRadius: radii.md,
        padding: 3,
        gap: 3,
      }}
    >
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={{
              flex: 1,
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 5,
              paddingVertical: 9,
              paddingHorizontal: 6,
              borderRadius: radii.sm,
              backgroundColor: selected ? colors.surface : 'transparent',
              borderWidth: selected ? StyleSheet.hairlineWidth : 0,
              borderColor: colors.border,
            }}
          >
            {option.icon ? (
              <Ionicons
                name={option.icon}
                size={14}
                color={selected ? colors.primary : colors.textMuted}
              />
            ) : null}
            <NativeText
              numberOfLines={1}
              style={{
                color: selected ? colors.text : colors.textMuted,
                fontWeight: selected ? '700' : '500',
                fontSize: fontSizes.sm,
              }}
            >
              {option.label}
            </NativeText>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Stepper({
  value,
  onChange,
  min = 0,
  max = 30,
  suffix,
}: {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  suffix?: string;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.decrease')}
        onPress={() => onChange(Math.max(min, value - 1))}
        disabled={value <= min}
        style={{
          width: mobileTokens.minTouchTarget,
          height: mobileTokens.minTouchTarget,
          borderRadius: radii.md,
          backgroundColor: colors.surfaceAlt,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: value <= min ? 0.4 : 1,
        }}
      >
        <Ionicons name="remove" size={22} color={colors.text} />
      </Pressable>
      <View style={{ minWidth: 74, alignItems: 'center' }}>
        <AppText variant="title">{value}</AppText>
        {suffix ? (
          <AppText variant="tiny" color={colors.textMuted}>
            {suffix}
          </AppText>
        ) : null}
      </View>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={t('common.increase')}
        onPress={() => onChange(Math.min(max, value + 1))}
        disabled={value >= max}
        style={{
          width: mobileTokens.minTouchTarget,
          height: mobileTokens.minTouchTarget,
          borderRadius: radii.md,
          backgroundColor: colors.surfaceAlt,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: value >= max ? 0.4 : 1,
        }}
      >
        <Ionicons name="add" size={22} color={colors.text} />
      </Pressable>
    </View>
  );
}

export function ModalSheet({
  visible,
  onClose,
  title,
  children,
  footer,
}: {
  visible: boolean;
  onClose: () => void;
  title: string;
  children: ReactNode;
  footer?: ReactNode;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const reducedMotion = useReducedMotion();
  return (
    <Modal
      visible={visible}
      transparent
      animationType={reducedMotion ? 'none' : 'slide'}
      onRequestClose={onClose}
    >
      <View style={{ flex: 1, backgroundColor: colors.overlay, justifyContent: 'flex-end' }}>
        <Pressable style={{ flex: 1 }} onPress={onClose} accessibilityLabel={t('common.close')} />
        <View
          style={{
            backgroundColor: colors.bgElevated,
            borderTopLeftRadius: radii.xl,
            borderTopRightRadius: radii.xl,
            padding: spacing.xl,
            paddingBottom: spacing.xxl,
            gap: spacing.md,
            maxHeight: '86%',
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <AppText variant="heading">{title}</AppText>
            <IconButton icon="close" onPress={onClose} label={t('common.close')} />
          </View>
          <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={{ gap: spacing.md }}>
            {children}
          </ScrollView>
          {footer}
        </View>
      </View>
    </Modal>
  );
}

export function DetailRow({
  icon,
  label,
  value,
}: {
  icon?: IconName;
  label: string;
  value: string;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
      {icon ? <Ionicons name={icon} size={16} color={colors.textFaint} /> : null}
      <AppText variant="caption" color={colors.textMuted} style={{ flex: 1 }}>
        {label}
      </AppText>
      <AppText variant="body" weight="600" numberOfLines={1} style={{ maxWidth: '58%' }}>
        {value}
      </AppText>
    </View>
  );
}

export interface SelectOption {
  value: string;
  label: string;
  detail?: string;
}

export function OptionList({
  options,
  value,
  onChange,
}: {
  options: SelectOption[];
  value: string | null;
  onChange: (value: string) => void;
}) {
  const { colors } = useTheme();
  return (
    <View style={{ gap: 6 }}>
      {options.map((option) => {
        const selected = option.value === value;
        return (
          <Pressable
            key={option.value}
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={() => onChange(option.value)}
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              padding: spacing.md,
              borderRadius: radii.md,
              borderWidth: 1,
              borderColor: selected ? colors.primary : colors.border,
              backgroundColor: selected ? colors.primarySoft : colors.surface,
            }}
          >
            <View style={{ flex: 1 }}>
              <AppText variant="body" weight="600">
                {option.label}
              </AppText>
              {option.detail ? (
                <AppText variant="caption" color={colors.textMuted}>
                  {option.detail}
                </AppText>
              ) : null}
            </View>
            {selected ? <Ionicons name="checkmark-circle" size={20} color={colors.primary} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

/** Status always carries a text label; color is only a secondary cue. */
export function StatusPill({ status, icon }: { status: string; icon?: IconName }) {
  const { t } = useI18n();
  return <Badge label={t(statusKey(status))} tone={statusTone(status)} icon={icon} />;
}

export function StatTile({
  label,
  value,
  hint,
  tone = 'teal',
  big = false,
}: {
  label: string;
  value: string | number;
  hint?: string;
  tone?: Tone;
  big?: boolean;
}) {
  const { colors } = useTheme();
  const accents: Record<Tone, string> = {
    teal: colors.primary,
    green: colors.success,
    amber: colors.warning,
    red: colors.danger,
    slate: colors.textMuted,
    blue: colors.info,
    orange: colors.orange,
  };
  return (
    <View
      style={{
        flex: 1,
        minWidth: 120,
        gap: spacing.xs,
        padding: spacing.md,
        borderRadius: radii.md,
        backgroundColor: colors.surfaceAlt,
        borderLeftWidth: 3,
        borderLeftColor: accents[tone],
      }}
    >
      <AppText variant="tiny" color={colors.textMuted}>{label}</AppText>
      <AppText variant={big ? 'title' : 'heading'} weight="800">{value}</AppText>
      {hint ? (
        <AppText variant="tiny" color={colors.textFaint}>{hint}</AppText>
      ) : null}
    </View>
  );
}

export function Skeleton({
  width = '100%',
  height = 12,
  circle = false,
}: {
  width?: number | `${number}%`;
  height?: number;
  circle?: boolean;
}) {
  const { colors } = useTheme();
  return (
    <View
      style={{
        width,
        height,
        borderRadius: circle ? radii.pill : radii.sm,
        backgroundColor: colors.surfaceMuted,
      }}
    />
  );
}

/** Route color comes from the API; text color is computed so contrast holds in both themes. */
export function RouteChip({
  code,
  color,
  selected = false,
  onPress,
}: {
  code: string;
  color: string | null;
  selected?: boolean;
  onPress?: () => void;
}) {
  const { colors } = useTheme();
  const background = color ?? colors.accent;
  const foreground = contrastText(background);
  const content = (
    <View
      style={{
        paddingHorizontal: spacing.sm,
        paddingVertical: spacing.xs,
        borderRadius: radii.sm,
        backgroundColor: background,
        borderWidth: selected ? 2 : 0,
        borderColor: foreground,
      }}
    >
      <AppText variant="tiny" weight="700" color={foreground} numberOfLines={1}>{code}</AppText>
    </View>
  );
  if (!onPress) return content;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={code}
      onPress={onPress}
      hitSlop={spacing.xs}
      style={{ opacity: selected ? 1 : 0.86 }}
    >
      {content}
    </Pressable>
  );
}



