import { useCallback, useEffect, useMemo, useState } from 'react';
import { Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import { formatDistance, formatEta, greetingKey, relativeTime } from '../../lib/format';
import { useDataSaver } from '../../lib/preferences';
import type { Announcement, FavoriteItem, LiveJeepney, Route, RouteLive } from '../../types/api';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';
import { contrastText, radii, spacing } from '../../theme/theme';
import {
  AppText,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Screen,
  ScrollScreen,
  SectionHeader,
  Spinner,
} from '../../components/ui';
import { BellButton, ScreenHeader } from '../../components/Header';
import { JeepneyCard } from '../../components/JeepneyCard';
import { MapView, type MapMarker } from '../../components/MapView';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import type { RootStackParamList, StudentTabParamList } from '../../navigation/types';

function useNow(intervalMs = 15000): number {
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(timer);
  }, [intervalMs]);
  return now;
}

export function HomeScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const route = useRoute<RouteProp<StudentTabParamList, 'Home'>>();
  const { user } = useAuth();
  const { t } = useI18n();
  const { colors } = useTheme();
  const dataSaver = useDataSaver();
  const now = useNow();

  const [routes, setRoutes] = useState<Route[]>([]);
  const [routeId, setRouteId] = useState<string | null>(null);
  const [stopId, setStopId] = useState<string | null>(null);
  const [live, setLive] = useState<RouteLive | null>(null);
  const [jeepneys, setJeepneys] = useState<LiveJeepney[]>([]);
  const [nearest, setNearest] = useState<LiveJeepney[]>([]);
  const [favorites, setFavorites] = useState<FavoriteItem[]>([]);
  const [subscriptions, setSubscriptions] = useState<{ routeId: string }[]>([]);
  const [coords, setCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [locationNote, setLocationNote] = useState<string | null>(null);
  const [online, setOnline] = useState(true);
  const [subscribing, setSubscribing] = useState(false);
  const [waiting, setWaiting] = useState(false);
  const [waitingRequestId, setWaitingRequestId] = useState<string | null>(null);
  const [waitingBusy, setWaitingBusy] = useState(false);
  const [announcements, setAnnouncements] = useState<Announcement[]>([]);

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOnline(Boolean(state.isConnected));
    });
    return () => unsubscribe();
  }, []);

  const selectedRoute = useMemo(
    () => routes.find((item) => item.id === routeId) ?? live?.route ?? null,
    [routes, routeId, live],
  );
  const selectedStop = useMemo(
    () => selectedRoute?.stops.find((stop) => stop.id === stopId) ?? null,
    [selectedRoute, stopId],
  );
  const favoriteRoute = useMemo(
    () => favorites.find((item) => item.type === 'route' && item.route?.id === routeId) ?? null,
    [favorites, routeId],
  );
  const isSubscribed = subscriptions.some((item) => item.routeId === routeId);

  const locate = useCallback(async (silent = false) => {
    try {
      const permission = await Location.requestForegroundPermissionsAsync();
      if (permission.status !== 'granted') {
        if (!silent) setLocationNote(t('home.locateError'));
        return;
      }
      const position = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      setCoords({ lat: position.coords.latitude, lng: position.coords.longitude });
      setLocationNote(null);
    } catch {
      if (!silent) setLocationNote(t('home.locateError'));
    }
  }, [t]);

  const loadRoute = useCallback(
    async (id: string, nextStopId?: string | null) => {
      const result = await api.routes.live(id, nextStopId ?? undefined);
      setLive(result);
      setJeepneys(result.jeepneys);
      return result;
    },
    [],
  );

  useEffect(() => {
    let active = true;
    void (async () => {
      try {
        const [routeList, favoriteList, subscriptionList, announcementList] = await Promise.all([
          api.routes.list(),
          api.favorites.list().catch(() => []),
          api.alerts.subscriptions().catch(() => []),
          api.announcements.list().catch(() => []),
        ]);
        if (!active) return;
        setRoutes(routeList);
        setFavorites(favoriteList);
        setSubscriptions(subscriptionList);
        setAnnouncements(announcementList);
        const requested = route.params?.routeId;
        const initial =
          (requested && routeList.some((item) => item.id === requested) ? requested : null) ??
          routeList[0]?.id ??
          null;
        setRouteId(initial);
      } catch (caught) {
        if (active) setError(t(errorKey(caught)));
      } finally {
        if (active) setLoading(false);
      }
    })();
    void locate(true);
    return () => {
      active = false;
    };
    // Run once on mount; the route param is only an initial hint.
  }, []);

  useEffect(() => {
    if (!route.params?.routeId) return;
    if (routes.some((item) => item.id === route.params?.routeId)) {
      setRouteId(route.params.routeId);
      setStopId(null);
    }
  }, [route.params?.routeId, routes]);

  useEffect(() => {
    if (!routeId) return;
    let active = true;
    setLoading((current) => current || live === null);
    setError(null);
    void loadRoute(routeId)
      .then((result) => {
        if (!active) return;
        setStopId((current) =>
          current && result.route.stops.some((stop) => stop.id === current) ? current : null,
        );
      })
      .catch((caught) => {
        if (active) setError(t(errorKey(caught)));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [routeId]);

  useEffect(() => {
    if (!routeId) return;
    if (stopId) {
      void loadRoute(routeId, stopId).then((result) => setJeepneys(result.jeepneys));
    } else {
      void loadRoute(routeId).then((result) => setJeepneys(result.jeepneys));
    }
  }, [stopId]);

  useEffect(() => {
    if (!routeId) {
      setNearest([]);
      return;
    }
    let active = true;
    const load = async (): Promise<void> => {
      try {
        if (stopId) {
          const result = await api.locations.nearest({ lat: 0, lng: 0, routeId, stopId, limit: 5 });
          if (active) setNearest(result.items);
        } else if (coords) {
          const result = await api.locations.nearest({
            lat: coords.lat,
            lng: coords.lng,
            routeId,
            limit: 5,
          });
          if (active) setNearest(result.items);
        } else if (active) {
          setNearest([]);
        }
      } catch {
        // The list keeps the previous result; the map remains usable.
      }
    };
    void load();
    const timer = setInterval(() => void load(), dataSaver ? 60000 : 25000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, [routeId, stopId, coords, dataSaver]);

  const loadRouteLive = useCallback(
    (id: string) => {
      void api.routes
        .live(id, stopId ?? undefined)
        .then((result) => {
          setLive(result);
          setJeepneys(result.jeepneys);
        })
        .catch(() => undefined);
    },
    [stopId],
  );

  const onLocation = useCallback(
    (payload: {
      jeepneyId: string;
      routeId: string | null;
      lat: number;
      lng: number;
      speed: number | null;
      heading: number | null;
      accuracy: number | null;
      recordedAt: string;
    }) => {
      if (payload.routeId !== routeId) return;
      setJeepneys((current) => {
        const index = current.findIndex((item) => item.jeepneyId === payload.jeepneyId);
        if (index === -1) {
          loadRouteLive(payload.routeId ?? routeId ?? '');
          return current;
        }
        const updated = [...current];
        const existing = updated[index];
        if (!existing) return current;
        updated[index] = {
          ...existing,
          lat: payload.lat,
          lng: payload.lng,
          speed: payload.speed,
          heading: payload.heading,
          accuracy: payload.accuracy,
          recordedAt: payload.recordedAt,
          ageSeconds: 0,
          isStale: false,
        };
        return updated;
      });
    },
    [routeId, loadRouteLive],
  );

  useSocketEvent('location:update', onLocation);

  useSocketEvent(
    'driver:status',
    useCallback(
      (payload) => {
        if (routeId && payload.routeId && payload.routeId !== routeId) return;
        setJeepneys((current) => {
          if (payload.status === 'offline') {
            return current.filter((item) => item.jeepneyId !== payload.jeepneyId);
          }
          return current.map((item) =>
            item.jeepneyId === payload.jeepneyId
              ? {
                  ...item,
                  driverStatus: payload.status,
                  seatAvailability: payload.seatAvailability,
                  lastSeenAt: payload.lastSeenAt,
                }
              : item,
          );
        });
      },
      [routeId],
    ),
  );

  useSocketEvent(
    'jeepney:offline',
    useCallback((payload) => {
      setJeepneys((current) => current.filter((item) => item.jeepneyId !== payload.jeepneyId));
    }, []),
  );

  useSocketEvent(
    'route:duty',
    useCallback(
      (payload) => {
        if (!routeId || payload.routeId !== routeId) return;
        if (payload.status === 'offline') {
          setJeepneys((current) => current.filter((item) => item.jeepneyId !== payload.jeepneyId));
          return;
        }
        loadRouteLive(routeId);
      },
      [routeId, loadRouteLive],
    ),
  );

  useFocusEffect(
    useCallback(() => {
      if (!routeId) return;
      loadRouteLive(routeId);
      void api.favorites.list().then(setFavorites).catch(() => undefined);
    }, [routeId]),
  );

  async function refresh(): Promise<void> {
    setRefreshing(true);
    setError(null);
    try {
      if (routeId) await loadRoute(routeId, stopId);
      const [favoriteList, subscriptionList, announcementList] = await Promise.all([
        api.favorites.list(),
        api.alerts.subscriptions(),
        api.announcements.list(),
      ]);
      setFavorites(favoriteList);
      setSubscriptions(subscriptionList);
      setAnnouncements(announcementList);
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setRefreshing(false);
    }
  }

  async function toggleFavorite(): Promise<void> {
    if (!routeId) return;
    try {
      const next = favoriteRoute
        ? await api.favorites.remove(favoriteRoute.id)
        : await api.favorites.add({ routeId });
      setFavorites(next);
    } catch (caught) {
      setError(t(errorKey(caught)));
    }
  }

  async function toggleSubscription(): Promise<void> {
    if (!routeId || subscribing) return;
    setSubscribing(true);
    try {
      const next = isSubscribed
        ? await api.alerts.unsubscribe(routeId)
        : await api.alerts.subscribe(routeId);
      setSubscriptions(next);
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setSubscribing(false);
    }
  }

  const markers = useMemo<MapMarker[]>(() => {
    const list: MapMarker[] = [];
    for (const stop of selectedRoute?.stops ?? []) {
      list.push({
        id: `stop:${stop.id}`,
        lat: stop.lat,
        lng: stop.lng,
        kind: 'stop',
        color: selectedRoute?.color ?? colors.primary,
        selected: stop.id === stopId,
      });
    }
    for (const jeepney of jeepneys) {
      list.push({
        id: `jeep:${jeepney.jeepneyId}`,
        lat: jeepney.lat,
        lng: jeepney.lng,
        kind: 'jeep',
        color: jeepney.routeColor ?? colors.primary,
      });
    }
    if (coords) {
      list.push({ id: 'user', lat: coords.lat, lng: coords.lng, kind: 'user' });
    }
    return list;
  }, [selectedRoute, jeepneys, coords, stopId, colors.primary]);

  const nearestList = stopId ? nearest : nearest.slice(0, 5);
  const newestUpdate = jeepneys
    .map((item) => item.recordedAt)
    .sort()
    .at(-1);

  if (loading && !live && routes.length === 0) {
    return (
      <Screen>
        <ScreenHeader title={t('common.appName')} />
        <Spinner label={t('common.loading')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        title={`${t(greetingKey())}${user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}`}
        subtitle={selectedRoute ? selectedRoute.name : t('home.subtitle')}
        right={<BellButton onPress={() => navigation.navigate('Notifications')} />}
      />

      {routes.length === 0 ? (
        <ScrollScreen
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />
          }
        >
          {error ? <ErrorBanner message={error} onRetry={() => void refresh()} /> : null}
          <EmptyState icon="git-branch-outline" title={t('home.noRoute')} body={t('home.noRouteBody')} />
        </ScrollScreen>
      ) : (
        <ScrollScreen
          contentStyle={{ paddingTop: spacing.sm }}
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />
          }
        >
          {error ? <ErrorBanner message={error} onRetry={() => void refresh()} /> : null}
          {locationNote ? <ErrorBanner message={locationNote} /> : null}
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

          {announcements.filter((item) => !item.isRead).length > 0 ? (
            <Pressable
              onPress={() => navigation.navigate('Announcements')}
              style={{
                gap: 4,
                padding: spacing.md,
                borderRadius: radii.md,
                backgroundColor: colors.infoSoft,
                borderWidth: 1,
                borderColor: colors.info,
              }}
            >
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="megaphone-outline" size={16} color={colors.info} />
                <AppText variant="label" color={colors.info} style={{ flex: 1 }}>
                  {t('home.announcements')}
                </AppText>
                <AppText variant="tiny" weight="700" color={colors.info}>
                  {t('announcements.unread', {
                    count: announcements.filter((item) => !item.isRead).length,
                  })}
                </AppText>
              </View>
              {announcements
                .filter((item) => !item.isRead)
                .slice(0, 2)
                .map((item) => (
                  <AppText key={item.id} variant="caption" numberOfLines={1}>
                    {item.title} — {item.message}
                  </AppText>
                ))}
            </Pressable>
          ) : null}

          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {routes.map((item) => {
              const selected = item.id === routeId;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    setRouteId(item.id);
                    setStopId(null);
                  }}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: 6,
                    paddingHorizontal: 12,
                    paddingVertical: 8,
                    borderRadius: radii.pill,
                    backgroundColor: selected ? item.color : colors.surface,
                    borderWidth: 1,
                    borderColor: selected ? item.color : colors.border,
                  }}
                >
                  <AppText
                    variant="caption"
                    weight="800"
                    color={selected ? contrastText(item.color) : colors.text}
                  >
                    {item.code}
                  </AppText>
                  <AppText
                    variant="tiny"
                    numberOfLines={1}
                    color={selected ? contrastText(item.color) : colors.textMuted}
                    style={{ maxWidth: 120 }}
                  >
                    {item.name}
                  </AppText>
                </Pressable>
              );
            })}
          </ScrollView>

          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {[
              { icon: 'git-compare-outline' as const, label: t('home.planTrip'), screen: 'TripPlanner' as const },
              { icon: 'calculator-outline' as const, label: t('home.fare'), screen: 'FareCalculator' as const },
              { icon: 'qr-code-outline' as const, label: t('home.scanQr'), screen: 'QrScan' as const },
              { icon: 'briefcase-outline' as const, label: t('home.lostFound'), screen: 'LostFound' as const },
            ].map((action) => (
              <Pressable
                key={action.screen}
                onPress={() => navigation.navigate(action.screen)}
                style={{
                  flexBasis: '48%',
                  flexGrow: 1,
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: 8,
                  padding: spacing.md,
                  borderRadius: radii.md,
                  backgroundColor: colors.surface,
                  borderWidth: 1,
                  borderColor: colors.border,
                }}
              >
                <Ionicons name={action.icon} size={20} color={colors.primary} />
                <AppText variant="caption" weight="600" style={{ flex: 1 }}>
                  {action.label}
                </AppText>
              </Pressable>
            ))}
          </View>

          {selectedRoute && selectedRoute.stops.length > 0 ? (
            <Button
              label={t('home.arrivalBoard')}
              variant="secondary"
              icon="list-outline"
              full
              onPress={() =>
                navigation.navigate('ArrivalBoard', {
                  routeId: selectedRoute.id,
                  stopId: stopId ?? selectedRoute.stops[0].id,
                })
              }
            />
          ) : null}

          {dataSaver ? (
            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <Ionicons name="cloud-offline-outline" size={24} color={colors.textMuted} />
              <View style={{ flex: 1 }}>
                <AppText variant="label">{t('dataSaver.mapHidden')}</AppText>
                <AppText variant="tiny" color={colors.textMuted}>
                  {t('dataSaver.mapHiddenBody')}
                </AppText>
              </View>
              <Button
                label={t('dataSaver.turnOff')}
                size="sm"
                variant="ghost"
                onPress={() => navigation.navigate('StudentTabs', { screen: 'Profile' })}
              />
            </Card>
          ) : (
          <View
            style={{
              borderRadius: radii.lg,
              overflow: 'hidden',
              borderWidth: 1,
              borderColor: colors.border,
              height: 310,
              backgroundColor: colors.surfaceAlt,
            }}
          >
            <MapView
              markers={markers}
              route={(selectedRoute?.stops ?? []).map((stop) => ({ lat: stop.lat, lng: stop.lng }))}
              routeColor={selectedRoute?.color ?? colors.primary}
              center={coords ?? undefined}
              zoom={14}
              fitKey={routeId ?? 'none'}
              onMarkerPress={(markerId) => {
                if (markerId.startsWith('jeep:')) {
                  navigation.navigate('Track', {
                    jeepneyId: markerId.slice(5),
                    routeId: routeId ?? undefined,
                  });
                } else if (markerId.startsWith('stop:')) {
                  const next = markerId.slice(5);
                  setStopId((current) => (current === next ? null : next));
                }
              }}
            />
            <View style={{ position: 'absolute', top: 10, left: 10, flexDirection: 'row', gap: 6 }}>
              <Badge
                label={t('home.liveNow', { count: jeepneys.length })}
                tone={jeepneys.length > 0 ? 'green' : 'slate'}
                icon="radio"
              />
              {selectedStop ? (
                <Badge label={selectedStop.name} tone="teal" icon="location" />
              ) : null}
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={t('home.yourLocation')}
              onPress={() => void locate()}
              style={{
                position: 'absolute',
                right: 12,
                bottom: 12,
                width: 40,
                height: 40,
                borderRadius: 20,
                backgroundColor: colors.surface,
                alignItems: 'center',
                justifyContent: 'center',
                borderWidth: 1,
                borderColor: colors.border,
              }}
            >
              <Ionicons name="locate" size={20} color={colors.primary} />
            </Pressable>
          </View>
          )}

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ gap: 2 }}>
              <AppText variant="heading">{selectedRoute?.name ?? t('home.selectRoute')}</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {selectedRoute
                  ? `${selectedRoute.origin} → ${selectedRoute.destination}`
                  : t('home.selectRoute')}
              </AppText>
            </View>
            <Pressable
              accessibilityRole="button"
              accessibilityLabel={favoriteRoute ? t('home.unfavoriteRoute') : t('home.favoriteRoute')}
              onPress={() => void toggleFavorite()}
              hitSlop={10}
              style={{
                width: 40,
                height: 40,
                borderRadius: 20,
                alignItems: 'center',
                justifyContent: 'center',
                backgroundColor: colors.surfaceAlt,
              }}
            >
              <Ionicons
                name={favoriteRoute ? 'heart' : 'heart-outline'}
                size={21}
                color={favoriteRoute ? colors.danger : colors.textMuted}
              />
            </Pressable>
          </View>

          {(selectedRoute?.stops.length ?? 0) > 0 ? (
            <View style={{ gap: 6 }}>
              <AppText variant="label" color={colors.textMuted}>
                {t('home.selectStop')}
              </AppText>
              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                <Pressable
                  onPress={() => setStopId(null)}
                  style={{
                    paddingHorizontal: 12,
                    paddingVertical: 7,
                    borderRadius: radii.pill,
                    backgroundColor: stopId === null ? colors.primary : colors.surface,
                    borderWidth: 1,
                    borderColor: stopId === null ? colors.primary : colors.border,
                  }}
                >
                  <AppText
                    variant="caption"
                    weight="600"
                    color={stopId === null ? colors.primaryText : colors.textMuted}
                  >
                    {t('common.all')}
                  </AppText>
                </Pressable>
                {selectedRoute?.stops.map((stop) => {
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

          {stopId && selectedRoute ? (
            <Button
              label={waiting ? t('home.waitingActive') : t('home.waitingHere')}
              onPress={() => {
                if (waiting && waitingRequestId) {
                  setWaitingBusy(true);
                  void (async () => {
                    try {
                      await api.waiting.cancel(waitingRequestId);
                      setWaiting(false);
                      setWaitingRequestId(null);
                    } catch (caught) {
                      setError(t(errorKey(caught)));
                    } finally {
                      setWaitingBusy(false);
                    }
                  })();
                } else {
                  setWaitingBusy(true);
                  void (async () => {
                    try {
                      const created = await api.waiting.create({ routeId: selectedRoute.id, stopId });
                      setWaiting(true);
                      setWaitingRequestId(created.id);
                    } catch (caught) {
                      setError(t(errorKey(caught)));
                    } finally {
                      setWaitingBusy(false);
                    }
                  })();
                }
              }}
              variant={waiting ? 'secondary' : 'primary'}
              icon={waiting ? 'checkmark-circle' : 'hand-right-outline'}
              loading={waitingBusy}
              full
            />
          ) : null}

          {jeepneys.length === 0 ? (
            <Card style={{ gap: spacing.sm }}>
              <EmptyState
                icon="bus-outline"
                title={t('home.noJeep')}
                body={t('home.noJeepBody')}
                tone="primary"
              />
              <Button
                label={isSubscribed ? t('home.notifying') : t('home.notifyMe')}
                onPress={() => void toggleSubscription()}
                variant={isSubscribed ? 'secondary' : 'primary'}
                icon={isSubscribed ? 'notifications' : 'notifications-outline'}
                loading={subscribing}
                full
              />
            </Card>
          ) : (
            <>
              <SectionHeader
                title={nearestList.length > 0 ? t('home.nearest') : t('common.onDuty')}
                icon="navigate"
                actionLabel={
                  newestUpdate ? t('home.lastUpdated', { time: relativeTime(newestUpdate, now) }) : undefined
                }
              />
              {(nearestList.length > 0 ? nearestList : jeepneys).map((jeepney) => (
                <JeepneyCard
                  key={jeepney.jeepneyId}
                  jeepney={jeepney}
                  showEta={Boolean(stopId)}
                  etaStopName={selectedStop?.name}
                  onPress={() =>
                    navigation.navigate('Track', {
                      jeepneyId: jeepney.jeepneyId,
                      routeId: jeepney.routeId ?? undefined,
                    })
                  }
                />
              ))}
            </>
          )}

          {live?.typicalTrip ? (
            <Card style={{ backgroundColor: colors.surfaceAlt }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Ionicons name="stats-chart-outline" size={16} color={colors.textMuted} />
                <AppText variant="label" color={colors.textMuted}>
                  {t('home.typicalTrip')}
                </AppText>
              </View>
              <AppText variant="caption" color={colors.textMuted}>
                {t('home.typicalTripBody', {
                  minutes: formatEta(live.typicalTrip.avgDurationMinutes),
                  distance: formatDistance(live.typicalTrip.avgDistanceKm),
                  count: live.typicalTrip.tripCount,
                })}
              </AppText>
              <AppText variant="tiny" color={colors.textFaint}>
                {t('home.typicalTripNone')}
              </AppText>
            </Card>
          ) : null}
        </ScrollScreen>
      )}
    </Screen>
  );
}


