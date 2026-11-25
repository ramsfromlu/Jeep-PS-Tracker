import { memo } from 'react';
import { Pressable, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import type { Route, Stop } from '../types/api';
import { useI18n } from '../i18n';
import { useTheme } from '../theme/ThemeProvider';
import { contrastText, radii, spacing } from '../theme/theme';
import { AppText, Badge, Card } from './ui';

interface RouteStopTimelineProps {
  stops: Route['stops'];
  fromStopId: string | null;
  toStopId: string | null;
  routeColor: string | null;
  onSelectStop: (stopId: string) => void;
}

function TimelineRow({
  stop,
  number,
  isFrom,
  isTo,
  highlighted,
  isLast,
  color,
  onPress,
  fromLabel,
  toLabel,
}: {
  stop: Stop;
  number: number;
  isFrom: boolean;
  isTo: boolean;
  highlighted: boolean;
  isLast: boolean;
  color: string;
  onPress: () => void;
  fromLabel: string;
  toLabel: string;
}) {
  const { colors } = useTheme();
  const circleBackground = highlighted ? color : colors.surface;
  const circleText = highlighted ? contrastText(color) : colors.textMuted;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={stop.name}
      accessibilityState={{ selected: isFrom || isTo }}
      onPress={onPress}
      style={{ flexDirection: 'row', gap: spacing.sm }}
    >
      <View style={{ width: spacing.xl, alignItems: 'center' }}>
        <View
          style={{
            width: spacing.xl,
            height: spacing.xl,
            borderRadius: radii.pill,
            alignItems: 'center',
            justifyContent: 'center',
            backgroundColor: circleBackground,
            borderWidth: highlighted ? 0 : 1,
            borderColor: colors.borderStrong,
          }}
        >
          <AppText variant="tiny" weight="800" color={circleText}>
            {number}
          </AppText>
        </View>
        {isLast ? null : (
          <View
            style={{
              width: 2,
              flex: 1,
              minHeight: spacing.xl,
              backgroundColor: highlighted ? color : colors.borderStrong,
            }}
          />
        )}
      </View>
      <View style={{ flex: 1, gap: spacing.xs, paddingBottom: isLast ? 0 : spacing.md }}>
        <AppText variant="label" numberOfLines={1}>
          {stop.name}
        </AppText>
        {isFrom || isTo ? (
          <View style={{ flexDirection: 'row', gap: spacing.xs }}>
            {isFrom ? <Badge label={fromLabel} tone="blue" icon="location-outline" /> : null}
            {isTo ? <Badge label={toLabel} tone="green" icon="flag-outline" /> : null}
          </View>
        ) : null}
      </View>
    </Pressable>
  );
}

/** Read-only visual order of real stops; no arrival times are synthesised. */
export const RouteStopTimeline = memo(function RouteStopTimeline({
  stops,
  fromStopId,
  toStopId,
  routeColor,
  onSelectStop,
}: RouteStopTimelineProps) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const fromIndex = stops.findIndex((stop) => stop.id === fromStopId);
  const toIndex = stops.findIndex((stop) => stop.id === toStopId);
  const color = routeColor ?? colors.primary;

  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Ionicons name="git-network-outline" size={18} color={colors.primary} />
        <View style={{ flex: 1, gap: 2 }}>
          <AppText variant="label">{t('routes.timeline')}</AppText>
          <AppText variant="tiny" color={colors.textMuted}>
            {t('routes.timelineBody')}
          </AppText>
        </View>
      </View>
      {stops.map((stop, index) => {
        const inRange =
          fromIndex !== -1 &&
          toIndex !== -1 &&
          index >= Math.min(fromIndex, toIndex) &&
          index <= Math.max(fromIndex, toIndex);
        return (
          <TimelineRow
            key={stop.id}
            stop={stop}
            number={stop.sequence ?? index + 1}
            isFrom={stop.id === fromStopId}
            isTo={stop.id === toStopId}
            highlighted={inRange}
            isLast={index === stops.length - 1}
            color={color}
            onPress={() => onSelectStop(stop.id)}
            fromLabel={t('routes.fromStop')}
            toLabel={t('routes.toStop')}
          />
        );
      })}
    </Card>
  );
});
