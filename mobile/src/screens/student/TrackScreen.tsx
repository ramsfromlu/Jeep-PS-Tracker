import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import NetInfo from '@react-native-community/netinfo';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import { useDataSaver } from '../../lib/preferences';
import {
  formatDistance,
  formatEta,
  relativeTime,
  statusKey,
  statusTone,
} from '../../lib/format';
import type { FavoriteItem, LiveJeepney, Route } from '../../types/api';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/theme';
import {
  AppText,
  Badge,
  Button,
  Card,
  DetailRow,
  EmptyState,
  ErrorBanner,
  Screen,
  ScrollScreen,
  SectionHeader,
  Segmented,
  Spinner,
} from '../../components/ui';
import { RoutePill, ScreenHeader } from '../../components/Header';
import { MapView, type MapMarker } from '../../components/MapView';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import { useRealtime } from '../../context/RealtimeContext';
import type { RootStackParamList } from '../../navigation/types';

function useTick(intervalMs = 15000): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

export function TrackScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const params = useRoute<RouteProp<RootStackParamList, 'Track'>>().params;
  const { t } = useI18n();
  const { colors } = useTheme();
  const { socket } = useRealtime();
  const dataSaver = useDataSaver();
  const now = useTick();

  const [route, setRoute] = useState<Route | null>(null);
  const [jeepney, setJeepney] = useState<LiveJeepney | null>(null);
  const [stopId, setStopId] = useState<string | null>(null);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [offline, setOffline] = useState(false);
  const [chatBusy, setChatBusy] = useState(false);
  const [feedbackBusy, setFeedbackBusy] = useState(false);
  const [feedbackNotice, setFeedbackNotice] = useState<string | null>(null);
  const [crowdLevel, setCrowdLevel] = useState<'low' | 'medium' | 'high'>('medium');

  const favorite = useMemo(
    () =>
      favorites.find(
        (item) => item.type === 'jeepney' && item.jeepney?.id === params.jeepneyId,
      ) ?? null,
    [favorites, params.jeepneyId],
  );

  const load = useCallback(async (): Promise<void> => {
    const routeId = params.routeId ?? jeepney?.routeId ?? route?.id ?? null;
    let routeLive = null;
    if (routeId) {
      routeLive = await api.routes.live(routeId, stopId ?? undefined);
      setRoute(routeLive.route);
    }
    let found = routeLive?.jeepneys.find((item) => item.jeepneyId === params.jeepneyId) ?? null;
    if (!found) {
      const all = await api.locations.live();
      found = all.find((item) => item.jeepneyId === params.jeepneyId) ?? null;
      if (found?.routeId && !routeId) {
        const detail = await api.routes.get(found.routeId).catch(() => null);
        if (detail) setRoute(detail);
      }
    }
    setJeepney(found);
    setOffline(!found);
  }, [params.jeepneyId, params.routeId, stopId, jeepney?.routeId, route?.id]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOnline(Boolean(state.isConnected));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError(null);
    void load()
      .catch((caught) => {
        if (active) setError(t(errorKey(caught)));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    void api.favorites.list().then((list) => {
      if (active) setFavorites(list);
    }).catch(() => undefined);
    return () => {
      active = false;
    };
  }, [stopId, params.jeepneyId, params.routeId]);

  useEffect(() => {
    socket.emit('jeepney:subscribe', { jeepneyId: params.jeepneyId });
    if (params.routeId) socket.emit('route:subscribe', { routeId: params.routeId });
  }, [socket, params.jeepneyId, params.routeId]);

  useSocketEvent(
    'location:update',
    useCallback(
      (payload) => {
        if (payload.jeepneyId !== params.jeepneyId) return;
        setOffline(false);
        setJeepney((current) =>
          current
            ? {
                ...current,
                lat: payload.lat,
                lng: payload.lng,
                speed: payload.speed,
                heading: payload.heading,
                accuracy: payload.accuracy,
                recordedAt: payload.recordedAt,
                ageSeconds: 0,
                isStale: false,
              }
            : current,
        );
      },
      [params.jeepneyId],
    ),
  );

  useSocketEvent(
    'driver:status',
    useCallback(
      (payload) => {
        if (payload.jeepneyId !== params.jeepneyId) return;
        if (payload.status === 'offline') {
          setOffline(true);
          return;
        }
        setJeepney((current) =>
          current
            ? {
                ...current,
                driverStatus: payload.status,
                seatAvailability: payload.seatAvailability,
                lastSeenAt: payload.lastSeenAt,
              }
            : current,
        );
      },
      [params.jeepneyId],
    ),
  );

  useSocketEvent(
    'jeepney:offline',
    useCallback(
      (payload) => {
        if (payload.jeepneyId === params.jeepneyId) setOffline(true);
      },
      [params.jeepneyId],
    ),
  );

  async function refresh(): Promise<void> {
    setRefreshing(true);
    setError(null);
    try {
      await load();
      setFavorites(await api.favorites.list());
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setRefreshing(false);
    }
  }

  async function toggleFavorite(): Promise<void> {
    try {
      const next = favorite
        ? await api.favorites.remove(favorite.id)
        : await api.favorites.add({ jeepneyId: params.jeepneyId });
      setFavorites(next);
    } catch (caught) {
      setError(t(errorKey(caught)));
    }
  }

  async function messageDriver(): Promise<void> {
    if (!jeepney || chatBusy) return;
    setChatBusy(true);
    try {
      const conversation = await api.conversations.create(jeepney.driverId);
      navigation.navigate('Conversation', {
        conversationId: conversation.id,
        counterpartName: conversation.counterpart.displayName,
        driverId: jeepney.driverId,
        jeepneyId: jeepney.jeepneyId,
      });
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setChatBusy(false);
    }
  }

  async function submitRating(rating: 'up' | 'down'): Promise<void> {
    if (!jeepney || feedbackBusy) return;
    setFeedbackBusy(true);
    setFeedbackNotice(null);
    try {
      await api.ratings.create({ driverId: jeepney.driverId, rating });
      setFeedbackNotice(t('feedback.ratingSent'));
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setFeedbackBusy(false);
    }
  }

  async function submitCrowd(): Promise<void> {
    if (!jeepney || feedbackBusy) return;
    setFeedbackBusy(true);
    setFeedbackNotice(null);
    try {
      await api.crowd.report({ jeepneyId: jeepney.jeepneyId, level: crowdLevel });
      setFeedbackNotice(t('feedback.crowdSent'));
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setFeedbackBusy(false);
    }
  }

  const markers = useMemo<MapMarker[]>(() => {
    const list: MapMarker[] = [];
    for (const stop of route?.stops ?? []) {
      list.push({
        id: `stop:${stop.id}`,
        lat: stop.lat,
        lng: stop.lng,
        kind: 'stop',
        color: route?.color ?? colors.primary,
        selected: stop.id === stopId,
      });
    }
    if (jeepney) {
      list.push({
        id: 'jeep',
        lat: jeepney.lat,
        lng: jeepney.lng,
        kind: 'jeep',
        color: jeepney.routeColor ?? colors.primary,
        selected: true,
      });
    }
    return list;
  }, [route, jeepney, stopId, colors.primary]);

  const stale =
    jeepney && (offline || jeepney.isStale || now - new Date(jeepney.recordedAt).getTime() > 90_000);
  const selectedStop = route?.stops.find((stop) => stop.id === stopId) ?? null;

  if (loading && !jeepney) {
    return (
      <Screen edges={['top', 'left', 'right']}>
        <ScreenHeader title={t('track.title')} onBack={() => navigation.goBack()} />
        <Spinner label={t('track.loading')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        title={jeepney ? `${jeepney.plateNo}` : t('track.title')}
        subtitle={route ? route.name : undefined}
        onBack={() => navigation.goBack()}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={favorite ? t('track.unfavorite') : t('track.favorite')}
            onPress={() => void toggleFavorite()}
            hitSlop={10}
            style={{
              width: 40,
              height: 40,
              borderRadius: 20,
              backgroundColor: colors.surfaceAlt,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons
              name={favorite ? 'heart' : 'heart-outline'}
              size={20}
              color={favorite ? colors.danger : colors.textMuted}
            />
          </Pressable>
        }
      />
      <ScrollScreen
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />
        }
      >
        {error ? <ErrorBanner message={error} onRetry={() => void refresh()} /> : null}
        {!online ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              backgroundColor: colors.warningSoft,
              borderRadius: radii.md,
              padding: spacing.md,
            }}
          >
            <Ionicons name="cloud-offline-outline" size={18} color={colors.warning} />
            <AppText variant="caption" color={colors.warning} style={{ flex: 1 }}>
              {t('duty.offlineBanner')}
            </AppText>
          </View>
        ) : null}

        {jeepney ? (
          <>
            {dataSaver ? (
              <Card style={{ gap: spacing.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
                  <Ionicons name="cloud-offline-outline" size={24} color={colors.textMuted} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="label">{t('dataSaver.mapHidden')}</AppText>
                    <AppText variant="tiny" color={colors.textMuted}>
                      {t('dataSaver.mapHiddenBody')}
                    </AppText>
                  </View>
                </View>
                <View style={{ flexDirection: 'row', gap: 6 }}>
                  <Badge
                    label={t(statusKey(jeepney.driverStatus))}
                    tone={statusTone(jeepney.driverStatus)}
                    icon="radio"
                  />
                  {stale ? (
                    <Badge label={t('home.stale')} tone="amber" icon="cloud-offline-outline" />
                  ) : null}
                </View>
              </Card>
            ) : (
              <View
                style={{
                  borderRadius: radii.lg,
                  overflow: 'hidden',
                  borderWidth: 1,
                  borderColor: colors.border,
                  height: 300,
                }}
              >
                <MapView
                  markers={markers}
                  route={(route?.stops ?? []).map((stop) => ({ lat: stop.lat, lng: stop.lng }))}
                  routeColor={route?.color ?? colors.primary}
                  fitKey={params.jeepneyId}
                  onMarkerPress={(markerId) => {
                    if (markerId.startsWith('stop:')) {
                      const next = markerId.slice(5);
                      setStopId((current) => (current === next ? null : next));
                    }
                  }}
                />
                <View style={{ position: 'absolute', top: 10, left: 10, gap: 6 }}>
                  <Badge
                    label={t(statusKey(jeepney.driverStatus))}
                    tone={statusTone(jeepney.driverStatus)}
                    icon="radio"
                  />
                  {stale ? (
                    <Badge label={t('home.stale')} tone="amber" icon="cloud-offline-outline" />
                  ) : null}
                </View>
              </View>
            )}

            {stale ? (
              <View
                style={{
                  flexDirection: 'row',
                  gap: spacing.sm,
                  backgroundColor: colors.warningSoft,
                  borderRadius: radii.md,
                  padding: spacing.md,
                }}
              >
                <Ionicons name="time-outline" size={18} color={colors.warning} />
                <AppText variant="caption" color={colors.warning} style={{ flex: 1 }}>
                  {t('track.staleWarning', { time: relativeTime(jeepney.recordedAt, now) })}
                </AppText>
              </View>
            ) : null}

            {(route?.stops.length ?? 0) > 0 ? (
              <View style={{ gap: 6 }}>
                <AppText variant="label" color={colors.textMuted}>
                  {t('home.selectStop')}
                </AppText>
                <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                  {route?.stops.map((stop) => {
                    const selected = stop.id === stopId;
                    return (
                      <Pressable
                        key={stop.id}
                        onPress={() => setStopId(selected ? null : stop.id)}
                        style={{
                          paddingHorizontal: 12,
                          paddingVertical: 7,
                          borderRadius: radii.pill,
                          backgroundColor: selected ? colors.primary : colors.surface,
                          borderWidth: 1,
                          borderColor: selected ? colors.primary : colors.border,
                        }}
                      >
                        <AppText
                          variant="caption"
                          weight="600"
                          color={selected ? colors.primaryText : colors.textMuted}
                        >
                          {stop.name}
                        </AppText>
                      </Pressable>
                    );
                  })}
                </ScrollView>
              </View>
            ) : null}

            <Card style={{ backgroundColor: colors.primarySoft }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="time" size={17} color={colors.primary} />
                <AppText variant="label" color={colors.primary}>
                  {selectedStop ? t('track.etaTo', { stop: selectedStop.name }) : t('track.position')}
                </AppText>
              </View>
              {selectedStop && jeepney.eta ? (
                <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: spacing.sm }}>
                  <AppText variant="display" color={colors.primary}>
                    {formatEta(jeepney.eta.etaMinutes)}
                  </AppText>
                  <AppText variant="caption" color={colors.primary} style={{ paddingBottom: 6 }}>
                    {formatDistance(jeepney.eta.distanceKm)}
                  </AppText>
                </View>
              ) : (
                <AppText variant="caption" color={colors.textMuted}>
                  {selectedStop ? t('track.statusUnknown') : t('track.noEta')}
                </AppText>
              )}
            </Card>

            <Card>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <View
                  style={{
                    width: 44,
                    height: 44,
                    borderRadius: 14,
                    backgroundColor: colors.surfaceAlt,
                    alignItems: 'center',
                    justifyContent: 'center',
                  }}
                >
                  <Ionicons name="person" size={22} color={colors.textMuted} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText variant="body" weight="700">
                    {jeepney.driverName}
                  </AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {t('track.driver')} · {relativeTime(jeepney.recordedAt, now)}
                  </AppText>
                </View>
                {route ? <RoutePill code={route.code} color={route.color} /> : null}
              </View>
              <DetailRow icon="bus-outline" label={t('track.vehicle')} value={jeepney.plateNo} />
              <DetailRow
                icon="people-outline"
                label={t('track.seats')}
                value={`${jeepney.seatAvailability ?? '—'} / ${jeepney.capacity}`}
              />
              <DetailRow
                icon="speedometer-outline"
                label={t('track.speed')}
                value={jeepney.speed === null ? '—' : `${Math.round(jeepney.speed)} km/h`}
              />
              <DetailRow
                icon="navigate-outline"
                label={t('track.accuracy')}
                value={jeepney.accuracy === null ? '—' : `${Math.round(jeepney.accuracy)} m`}
              />
              <DetailRow
                icon="time-outline"
                label={t('common.updated')}
                value={relativeTime(jeepney.recordedAt, now)}
              />
            </Card>

            <SectionHeader title={t('feedback.title')} icon="star-outline" />
            <Card style={{ gap: spacing.md }}>
              <View style={{ gap: 6 }}>
                <AppText variant="label" color={colors.textMuted}>
                  {t('feedback.rateDriver')}
                </AppText>
                <View style={{ flexDirection: 'row', gap: spacing.sm }}>
                  <Button
                    label={t('feedback.up')}
                    icon="thumbs-up-outline"
                    variant="success"
                    loading={feedbackBusy}
                    onPress={() => void submitRating('up')}
                    style={{ flex: 1 }}
                  />
                  <Button
                    label={t('feedback.down')}
                    icon="thumbs-down-outline"
                    variant="secondary"
                    loading={feedbackBusy}
                    onPress={() => void submitRating('down')}
                    style={{ flex: 1 }}
                  />
                </View>
              </View>
              <View style={{ gap: 6 }}>
                <AppText variant="label" color={colors.textMuted}>
                  {t('feedback.crowd')}
                </AppText>
                <Segmented<'low' | 'medium' | 'high'>
                  value={crowdLevel}
                  onChange={setCrowdLevel}
                  options={[
                    { value: 'low', label: t('feedback.crowdLow') },
                    { value: 'medium', label: t('feedback.crowdMedium') },
                    { value: 'high', label: t('feedback.crowdHigh') },
                  ]}
                />
                <Button
                  label={t('feedback.sendCrowd')}
                  icon="people-outline"
                  variant="ghost"
                  size="sm"
                  loading={feedbackBusy}
                  onPress={() => void submitCrowd()}
                />
              </View>
              {feedbackNotice ? (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Ionicons name="checkmark-circle" size={16} color={colors.success} />
                  <AppText variant="caption" color={colors.success}>
                    {feedbackNotice}
                  </AppText>
                </View>
              ) : null}
            </Card>

            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <Button
                label={t('track.message')}
                onPress={() => void messageDriver()}
                icon="chatbubble-outline"
                loading={chatBusy}
                style={{ flex: 1 }}
              />
              <Button
                label={t('track.report')}
                onPress={() =>
                  navigation.navigate('Report', {
                    driverId: jeepney.driverId,
                    jeepneyId: jeepney.jeepneyId,
                    driverName: jeepney.driverName,
                    plateNo: jeepney.plateNo,
                  })
                }
                variant="secondary"
                icon="flag-outline"
                style={{ flex: 1 }}
              />
              <Button
                label={t('share.title')}
                onPress={() =>
                  navigation.navigate('ShareTrip', {
                    jeepneyId: jeepney.jeepneyId,
                    ...(jeepney.routeId ? { routeId: jeepney.routeId } : {}),
                  })
                }
                variant="secondary"
                icon="link-outline"
                style={{ flex: 1 }}
              />
            </View>
          </>
        ) : (
          <EmptyState
            icon="bus-outline"
            title={t('track.offlineTitle')}
            body={t('track.offlineBody', { time: '—' })}
            actionLabel={t('common.retry')}
            onAction={() => void refresh()}
            tone="danger"
          />
        )}
      </ScrollScreen>
    </Screen>
  );
}


