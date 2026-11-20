import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import { formatDateTime, formatDistance, statusKey, statusTone } from '../../lib/format';
import type { Trip } from '../../types/api';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/theme';
import {
  AppText,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Screen,
  ScrollScreen,
  Spinner,
} from '../../components/ui';
import { ScreenHeader } from '../../components/Header';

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
  }, []);

  // Initial load.
  useEffect(() => {
    void load(1, false);
  }, [load]);

  async function refresh(): Promise<void> {
    setRefreshing(true);
    await load(1, false);
  }

  async function loadMore(): Promise<void> {
    if (loadingMore || items.length >= total) return;
    setLoadingMore(true);
    await load(page + 1, true);
  }

  return (
    <Screen>
      <ScreenHeader title={t('trips.title')} subtitle={total > 0 ? `${total}` : undefined} />
      {loading ? (
        <Spinner label={t('common.loading')} />
      ) : (
        <ScrollScreen
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />
          }
        >
          {error ? <ErrorBanner message={error} onRetry={() => void load(1, false)} /> : null}
          {items.length === 0 ? (
            <EmptyState icon="time-outline" title={t('trips.empty')} body={t('trips.emptyBody')} />
          ) : (
            items.map((trip) => (
              <Card key={trip.id} style={{ padding: spacing.md, gap: spacing.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <View
                    style={{
                      width: 40,
                      height: 40,
                      borderRadius: radii.md,
                      backgroundColor: colors.primarySoft,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name="map-outline" size={20} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="body" weight="700" numberOfLines={1}>
                      {trip.route?.name ?? t('duty.route')}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      {trip.jeepney?.plateNo ?? '—'}
                    </AppText>
                  </View>
                  <Badge
                    label={t(statusKey(trip.status))}
                    tone={statusTone(trip.status)}
                  />
                </View>
                <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: spacing.md }}>
                  <View style={{ gap: 2 }}>
                    <AppText variant="tiny" color={colors.textFaint}>
                      {t('trips.started')}
                    </AppText>
                    <AppText variant="caption" weight="600">
                      {formatDateTime(trip.startedAt)}
                    </AppText>
                  </View>
                  {trip.endedAt ? (
                    <View style={{ gap: 2 }}>
                      <AppText variant="tiny" color={colors.textFaint}>
                        {t('trips.ended')}
                      </AppText>
                      <AppText variant="caption" weight="600">
                        {formatDateTime(trip.endedAt)}
                      </AppText>
                    </View>
                  ) : null}
                  {trip.distanceKm !== null ? (
                    <View style={{ gap: 2 }}>
                      <AppText variant="tiny" color={colors.textFaint}>
                        {t('trips.distance')}
                      </AppText>
                      <AppText variant="caption" weight="600">
                        {formatDistance(trip.distanceKm)}
                      </AppText>
                    </View>
                  ) : null}
                  <View style={{ gap: 2 }}>
                    <AppText variant="tiny" color={colors.textFaint}>
                      {t('trips.points')}
                    </AppText>
                    <AppText variant="caption" weight="600">
                      {trip.pointCount}
                    </AppText>
                  </View>
                </View>
              </Card>
            ))
          )}
          {items.length > 0 && items.length < total ? (
            <Button
              label={loadingMore ? t('common.loading') : t('trips.loadMore')}
              onPress={() => void loadMore()}
              variant="secondary"
              full
              loading={loadingMore}
            />
          ) : null}
        </ScrollScreen>
      )}
    </Screen>
  );
}


