import { memo, useCallback, useEffect, useState } from 'react';
import { FlatList, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import {
  formatDateTime,
  formatDistance,
  formatDuration,
  statusKey,
  statusTone,
} from '../../lib/format';
import type { DriverDaySummary, Trip } from '../../types/api';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';
import { mobileTokens, radii, spacing } from '../../theme/theme';
import {
  AppText,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Screen,
  Spinner,
} from '../../components/ui';
import { ScreenHeader } from '../../components/Header';

const TripRow = memo(function TripRow({ trip }: { trip: Trip }) {
  const { t } = useI18n();
  const { colors } = useTheme();
  const label = [
    trip.route?.name ?? t('duty.route'),
    trip.jeepney?.plateNo ?? '',
    t(statusKey(trip.status)),
    `${t('trips.started')} ${formatDateTime(trip.startedAt)}`,
    trip.endedAt ? `${t('trips.ended')} ${formatDateTime(trip.endedAt)}` : '',
    trip.distanceKm !== null ? `${t('trips.distance')} ${formatDistance(trip.distanceKm)}` : '',
    `${t('trips.points')} ${trip.pointCount}`,
  ]
    .filter(Boolean)
    .join('. ');

  return (
    <Card style={{ padding: spacing.md, gap: spacing.sm }}>
      <View accessibilityLabel={label} style={{ gap: spacing.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
          <View
            style={{
              width: mobileTokens.minTouchTarget,
              height: mobileTokens.minTouchTarget,
              borderRadius: radii.md,
              backgroundColor: colors.primarySoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="map-outline" size={22} color={colors.primary} />
          </View>
          <View style={{ flex: 1, gap: spacing.xs }}>
            <AppText variant="body" weight="700" numberOfLines={1}>
              {trip.route?.name ?? t('duty.route')}
            </AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {trip.jeepney?.plateNo ?? '—'}
            </AppText>
          </View>
          <Badge label={t(statusKey(trip.status))} tone={statusTone(trip.status)} />
        </View>
        <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
          <View style={{ gap: spacing.xs }}>
            <AppText variant="tiny" color={colors.textFaint}>
              {t('trips.started')}
            </AppText>
            <AppText variant="caption" weight="600">
              {formatDateTime(trip.startedAt)}
            </AppText>
          </View>
          {trip.endedAt ? (
            <View style={{ gap: spacing.xs }}>
              <AppText variant="tiny" color={colors.textFaint}>
                {t('trips.ended')}
              </AppText>
              <AppText variant="caption" weight="600">
                {formatDateTime(trip.endedAt)}
              </AppText>
            </View>
          ) : null}
          {trip.distanceKm !== null ? (
            <View style={{ gap: spacing.xs }}>
              <AppText variant="tiny" color={colors.textFaint}>
                {t('trips.distance')}
              </AppText>
              <AppText variant="caption" weight="600">
                {formatDistance(trip.distanceKm)}
              </AppText>
            </View>
          ) : null}
          <View style={{ gap: spacing.xs }}>
            <AppText variant="tiny" color={colors.textFaint}>
              {t('trips.points')}
            </AppText>
            <AppText variant="caption" weight="600">
              {trip.pointCount}
            </AppText>
          </View>
        </View>
      </View>
    </Card>
  );
});

const DailySummary = memo(function DailySummary({ summary }: { summary: DriverDaySummary }) {
  const { t } = useI18n();
  const { colors } = useTheme();
  return (
    <Card style={{ gap: spacing.md }}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Ionicons name="stats-chart-outline" size={22} color={colors.primary} />
        <View style={{ flex: 1 }}>
          <AppText variant="heading">{t('driverSummary.title')}</AppText>
          <AppText variant="tiny" color={colors.textMuted}>
            {t('driverSummary.today')} · {summary.date}
          </AppText>
        </View>
        {summary.jeepney ? <Badge label={summary.jeepney.plateNo} tone="teal" /> : null}
      </View>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
        <View
          accessibilityLabel={`${summary.trips} ${t('driverSummary.trips')}`}
          style={{ flexBasis: '30%', flexGrow: 1, gap: spacing.xs }}
        >
          <AppText variant="title">{summary.trips}</AppText>
          <AppText variant="tiny" color={colors.textFaint}>
            {t('driverSummary.trips')}
          </AppText>
        </View>
        <View
          accessibilityLabel={`${formatDistance(summary.distanceKm)} ${t('driverSummary.distance')}`}
          style={{ flexBasis: '30%', flexGrow: 1, gap: spacing.xs }}
        >
          <AppText variant="title">{formatDistance(summary.distanceKm)}</AppText>
          <AppText variant="tiny" color={colors.textFaint}>
            {t('driverSummary.distance')}
          </AppText>
        </View>
        <View
          accessibilityLabel={`${formatDuration(summary.activeMinutes)} ${t('driverSummary.activeTime')}`}
          style={{ flexBasis: '30%', flexGrow: 1, gap: spacing.xs }}
        >
          <AppText variant="title">{formatDuration(summary.activeMinutes)}</AppText>
          <AppText variant="tiny" color={colors.textFaint}>
            {t('driverSummary.activeTime')}
          </AppText>
        </View>
      </View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
        <Ionicons name="thumbs-up-outline" size={18} color={colors.success} />
        <AppText variant="caption" color={colors.textMuted}>
          {summary.ratings.total > 0
            ? t('driverSummary.ratings', {
                up: summary.ratings.up,
                down: summary.ratings.down,
              })
            : t('driverSummary.noRatings')}
        </AppText>
      </View>
    </Card>
  );
});

export function TripsScreen() {
  const { t } = useI18n();
  const { colors } = useTheme();

  const [items, setItems] = useState<Trip[]>([]);
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<DriverDaySummary | null>(null);

  const load = useCallback(async (nextPage = 1, append = false) => {
    try {
      const result = await api.drivers.trips(nextPage, 20);
      setItems((current) => (append ? [...current, ...result.items] : result.items));
      setTotal(result.total);
      setPage(nextPage);
      setError(null);
    } catch (caught) {
      setError(`${t('trips.loadError')} ${t(errorKey(caught))}`);
    } finally {
      setLoading(false);
      setLoadingMore(false);
      setRefreshing(false);
    }
  }, [t]);

  const loadSummary = useCallback(async () => {
    try {
      setSummary(await api.drivers.summary());
    } catch {
      // The trip list stays usable if the summary fails.
    }
  }, []);

  useEffect(() => {
    void load(1, false);
    void loadSummary();
  }, [load, loadSummary]);

  async function refresh(): Promise<void> {
    setRefreshing(true);
    await Promise.all([load(1, false), loadSummary()]);
  }

  async function loadMore(): Promise<void> {
    if (loadingMore || items.length >= total) return;
    setLoadingMore(true);
    await load(page + 1, true);
  }

  return (
    <Screen>
      <ScreenHeader
        title={t('trips.title')}
        subtitle={total > 0 ? t('trips.count', { count: total }) : undefined}
      />
      {loading ? (
        <Spinner label={t('common.loading')} />
      ) : (
        <FlatList
          data={items}
          keyExtractor={(item) => item.id}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={() => void refresh()}
              tintColor={colors.primary}
            />
          }
          removeClippedSubviews
          initialNumToRender={8}
          windowSize={7}
          contentContainerStyle={{ padding: spacing.lg, gap: spacing.sm }}
          renderItem={({ item }) => <TripRow trip={item} />}
          ListHeaderComponent={
            <View style={{ gap: spacing.md, paddingBottom: spacing.sm }}>
              {error ? <ErrorBanner message={error} onRetry={() => void load(1, false)} /> : null}
              {summary ? <DailySummary summary={summary} /> : null}
            </View>
          }
          ListEmptyComponent={
            <EmptyState icon="time-outline" title={t('trips.empty')} body={t('trips.emptyBody')} />
          }
          ListFooterComponent={
            items.length > 0 && items.length < total ? (
              <Button
                label={loadingMore ? t('common.loading') : t('trips.loadMore')}
                onPress={() => void loadMore()}
                variant="secondary"
                full
                loading={loadingMore}
              />
            ) : undefined
          }
        />
      )}
    </Screen>
  );
}
