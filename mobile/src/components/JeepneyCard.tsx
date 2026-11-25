import { memo } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { LiveJeepney } from '../types/api';
import { useTheme } from '../theme/ThemeProvider';
import { radii, spacing } from '../theme/theme';
import { formatEta, formatDistance, relativeTime, statusKey, statusTone } from '../lib/format';
import { useI18n } from '../i18n';
import { AppText, Badge, Card } from './ui';
import { RoutePill } from './Header';

export const JeepneyCard = memo(function JeepneyCard({
  jeepney,
  onPress,
  showEta = false,
  etaStopName,
  compact = false,
}: {
  jeepney: LiveJeepney;
  onPress?: () => void;
  showEta?: boolean;
  etaStopName?: string;
  compact?: boolean;
}) {
  const { colors } = useTheme();
  const { t } = useI18n();
  const tone = statusTone(jeepney.driverStatus);
  const seats = jeepney.seatAvailability;
  const seatTone =
    seats === null ? 'slate' : seats === 0 ? 'red' : seats <= 3 ? 'amber' : 'green';

  return (
    <Card onPress={onPress} style={compact ? { padding: spacing.md } : undefined}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <View
          style={{
            width: 42,
            height: 42,
            borderRadius: 14,
            backgroundColor: colors.primarySoft,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Ionicons name="bus" size={21} color={colors.primary} />
        </View>
        <View style={{ flex: 1, gap: 2 }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
            <AppText variant="body" weight="700">
              {jeepney.plateNo}
            </AppText>
            {jeepney.routeCode ? (
              <RoutePill code={jeepney.routeCode} color={jeepney.routeColor} />
            ) : null}
          </View>
          <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
            {jeepney.driverName}
            {jeepney.bodyNo ? ` · ${jeepney.bodyNo}` : ''}
          </AppText>
        </View>
        <Badge label={t(statusKey(jeepney.driverStatus))} tone={tone} />
      </View>

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, flexWrap: 'wrap' }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name="person-outline" size={14} color={colors.textFaint} />
          <AppText variant="caption" color={colors.textMuted}>
            {seats === null ? t('common.unknown') : `${seats}/${jeepney.capacity}`} {t('common.seats')}
          </AppText>
        </View>
        {jeepney.distanceKm !== undefined ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
            <Ionicons name="navigate-outline" size={14} color={colors.textFaint} />
            <AppText variant="caption" color={colors.textMuted}>
              {formatDistance(jeepney.distanceKm)}
            </AppText>
          </View>
        ) : null}
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
          <Ionicons name="time-outline" size={14} color={colors.textFaint} />
          <AppText variant="caption" color={colors.textMuted}>
            {relativeTime(jeepney.recordedAt)}
          </AppText>
        </View>
      </View>

      {showEta && jeepney.eta ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            justifyContent: 'space-between',
            backgroundColor: colors.primarySoft,
            borderRadius: radii.md,
            paddingHorizontal: spacing.md,
            paddingVertical: 8,
          }}
        >
          <AppText variant="caption" color={colors.primary} weight="600" style={{ flex: 1 }}>
            {etaStopName ? t('home.etaTo', { stop: etaStopName }) : t('track.etaTo', { stop: '' })}
          </AppText>
          <AppText variant="heading" color={colors.primary}>
            {formatEta(jeepney.eta.etaMinutes)}
          </AppText>
        </View>
      ) : null}

      {seatTone === 'red' && seats === 0 ? (
        <AppText variant="tiny" color={colors.danger}>
          {t('status.full')}
        </AppText>
      ) : null}
    </Card>
  );
});


