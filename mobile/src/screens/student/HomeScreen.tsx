import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, Pressable, RefreshControl, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import { formatDistance, formatEta, greetingKey, relativeTime } from '../../lib/format';
import {
  hasSeenMapIntro,
  setMapIntroSeen,
  useDataSaver,
} from '../../lib/preferences';
import type {
  Announcement,
  FavoriteItem,
  LiveJeepney,
  Route,
  RouteLive,
} from '../../types/api';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';
import { cardShadow, radii, spacing } from '../../theme/theme';
import {
  AppText,
  Badge,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  IconButton,
  Input,
  ModalSheet,
  RouteChip,
  Screen,
  Skeleton,
  Spinner,
  StatTile,
  StatusPill,
} from '../../components/ui';
import { ScreenHeader } from '../../components/Header';
import { JeepneyCard } from '../../components/JeepneyCard';
import { MapView, type MapMarker } from '../../components/MapView';
import { MapIntro } from '../../components/MapIntro';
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
  const route = useRoute<RouteProp<StudentTabParamList, 'Map'>>();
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
  const [routeSheetVisible, setRouteSheetVisible] = useState(false);
  const [routeQuery, setRouteQuery] = useState('');
  const [selectedJeepId, setSelectedJeepId] = useState<string | null>(null);
  const [introVisible, setIntroVisible] = useState(false);
  const [introStep, setIntroStep] = useState(0);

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
  const unreadAnnouncements = announcements.filter((item) => !item.isRead).length;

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

  useEffect(() => {
    let active = true;
    void hasSeenMapIntro().then((seen) => {
      if (active && !seen) setIntroVisible(true);
    });
    return () => {
      active = false;
    };
  }, []);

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
    void loadRoute(routeId, stopId).then((result) => setJeepneys(result.jeepneys));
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
  const routePoints = useMemo(
    () => (selectedRoute?.stops ?? []).map((stop) => ({ lat: stop.lat, lng: stop.lng })),
    [selectedRoute],
  );
  const mapStyle = useMemo(
    () => ({
      position: 'absolute' as const,
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: colors.surfaceAlt,
    }),
    [colors.surfaceAlt],
  );
  const onMarkerPress = useCallback((markerId: string) => {
    if (markerId.startsWith('jeep:')) {
      setSelectedJeepId(markerId.slice(5));
    } else if (markerId.startsWith('stop:')) {
      const next = markerId.slice(5);
      setStopId((current) => (current === next ? null : next));
    }
  }, []);

  const nearestList = useMemo(
    () => (stopId ? nearest : nearest.slice(0, 5)),
    [nearest, stopId],
  );
  const jeepList = useMemo(
    () => (nearestList.length > 0 ? nearestList : jeepneys),
    [nearestList, jeepneys],
  );
  const newestUpdate = useMemo(
    () =>
      jeepneys
        .map((item) => item.recordedAt)
        .sort()
        .at(-1),
    [jeepneys],
  );
  const selectedJeepney = useMemo(
    () =>
      selectedJeepId
        ? jeepList.find((item) => item.jeepneyId === selectedJeepId) ?? null
        : null,
    [jeepList, selectedJeepId],
  );
  const filteredRoutes = useMemo(() => {
    const query = routeQuery.trim().toLowerCase();
    if (!query) return routes;
    return routes.filter(
      (item) =>
        item.code.toLowerCase().includes(query) ||
        item.name.toLowerCase().includes(query) ||
        item.stops.some((stop) => stop.name.toLowerCase().includes(query)),
    );
  }, [routes, routeQuery]);

  function closeIntro(enableLocation = false): void {
    setIntroVisible(false);
    setMapIntroSeen().catch(() => undefined);
    if (enableLocation) void locate();
  }

  return (
    <Screen>
      <View style={{ flex: 1 }}>
        {dataSaver ? (
          <ScrollView
            refreshControl={
              <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />
            }
            contentContainerStyle={{ padding: spacing.lg, gap: spacing.md }}
            showsVerticalScrollIndicator={false}
          >
            <ScreenHeader
              title={`${t(greetingKey())}${user?.displayName ? `, ${user.displayName.split(' ')[0]}` : ''}`}
              subtitle={selectedRoute ? selectedRoute.name : t('home.subtitle')}
            />
            {!online ? (
              <View
                accessibilityRole="alert"
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                  padding: spacing.md,
                  borderRadius: radii.md,
                  backgroundColor: colors.warningSoft,
                }}
              >
                <Ionicons name="cloud-offline-outline" size={18} color={colors.warning} />
                <AppText variant="caption" color={colors.warning} style={{ flex: 1 }}>
                  {t('duty.offlineBanner')}
                </AppText>
              </View>
            ) : null}
            {error ? <ErrorBanner message={error} onRetry={() => void refresh()} /> : null}
            {locationNote ? <ErrorBanner message={locationNote} /> : null}
            {loading && routes.length === 0 ? <Spinner label={t('common.loading')} /> : null}
            {routes.length === 0 && !loading ? (
              <Card style={{ gap: spacing.md }}>
                <EmptyState icon="git-branch-outline" title={t('home.noRoute')} body={t('home.noRouteBody')} />
                <Button label={t('common.retry')} onPress={() => void refresh()} full />
              </Card>
            ) : null}

            <Card style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
              <Ionicons name="cloud-offline-outline" size={22} color={colors.textMuted} />
              <View style={{ flex: 1, gap: 2 }}>
                <AppText variant="label">{t('dataSaver.mapHidden')}</AppText>
                <AppText variant="tiny" color={colors.textMuted}>
                  {t('dataSaver.mapHiddenBody')}
                </AppText>
              </View>
              <Button
                label={t('dataSaver.turnOff')}
                size="sm"
                variant="secondary"
                onPress={() => navigation.navigate('StudentTabs', { screen: 'Profile' })}
              />
            </Card>

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
              {routes.map((item) => (
                <RouteChip
                  key={item.id}
                  code={item.code}
                  color={item.color}
                  selected={item.id === routeId}
                  onPress={() => {
                    setRouteId(item.id);
                    setStopId(null);
                  }}
                />
              ))}
            </ScrollView>

            {selectedRoute ? (
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="heading">{selectedRoute.name}</AppText>
                  <AppText variant="caption" color={colors.textMuted}>
                    {selectedRoute.origin} → {selectedRoute.destination}
                  </AppText>
                </View>
                <IconButton
                  icon={favoriteRoute ? 'heart' : 'heart-outline'}
                  label={favoriteRoute ? t('home.unfavoriteRoute') : t('home.favoriteRoute')}
                  onPress={() => void toggleFavorite()}
                />
              </View>
            ) : null}

            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: stopId === null }}
                onPress={() => setStopId(null)}
                style={{
                  paddingHorizontal: spacing.md,
                  paddingVertical: spacing.sm,
                  borderRadius: radii.pill,
                  backgroundColor: stopId === null ? colors.primary : colors.surface,
                  borderWidth: 1,
                  borderColor: stopId === null ? colors.primary : colors.border,
                }}
              >
                <AppText variant="caption" weight="700" color={stopId === null ? colors.primaryText : colors.textMuted}>
                  {t('common.all')}
                </AppText>
              </Pressable>
              {(selectedRoute?.stops ?? []).map((stop) => {
                const selected = stop.id === stopId;
                return (
                  <Pressable
                    key={stop.id}
                    accessibilityRole="button"
                    accessibilityState={{ selected }}
                    onPress={() => setStopId(selected ? null : stop.id)}
                    style={{
                      paddingHorizontal: spacing.md,
                      paddingVertical: spacing.sm,
                      borderRadius: radii.pill,
                      backgroundColor: selected ? colors.primary : colors.surface,
                      borderWidth: 1,
                      borderColor: selected ? colors.primary : colors.border,
                    }}
                  >
                    <AppText variant="caption" weight="700" color={selected ? colors.primaryText : colors.textMuted}>
                      {stop.name}
                    </AppText>
                  </Pressable>
                );
              })}
            </ScrollView>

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

            {jeepList.length === 0 ? (
              <Card style={{ gap: spacing.sm }}>
                <EmptyState icon="bus-outline" title={t('map.noJeeps')} body={t('map.noJeepsBody')} />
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
              <FlatList
                data={jeepList}
                keyExtractor={(item) => item.jeepneyId}
                scrollEnabled={false}
                removeClippedSubviews
                initialNumToRender={5}
                windowSize={7}
                contentContainerStyle={{ gap: spacing.sm }}
                renderItem={({ item }) => (
                  <JeepneyCard
                    jeepney={item}
                    compact
                    showEta={Boolean(stopId)}
                    etaStopName={selectedStop?.name}
                    onPress={() => setSelectedJeepId(item.jeepneyId)}
                  />
                )}
              />
            )}

            {live?.typicalTrip ? (
              <Card style={{ backgroundColor: colors.surfaceAlt }}>
                <AppText variant="label" color={colors.textMuted}>
                  {t('home.typicalTrip')}
                </AppText>
                <AppText variant="caption" color={colors.textMuted}>
                  {t('home.typicalTripBody', {
                    minutes: formatEta(live.typicalTrip.avgDurationMinutes),
                    distance: formatDistance(live.typicalTrip.avgDistanceKm),
                    count: live.typicalTrip.tripCount,
                  })}
                </AppText>
              </Card>
            ) : null}
          </ScrollView>
        ) : (
          <>
            <MapView
              markers={markers}
              route={routePoints}
              routeColor={selectedRoute?.color ?? colors.primary}
              center={coords ?? undefined}
              zoom={14}
              fitKey={`${routeId ?? 'none'}:${stopId ?? 'all'}`}
              onMarkerPress={onMarkerPress}
              style={mapStyle}
            />

            <View
              pointerEvents="box-none"
              style={{ position: 'absolute', top: 0, left: 0, right: 0, padding: spacing.md, gap: spacing.sm }}
            >
              <View pointerEvents="box-none" style={{ flexDirection: 'row', gap: spacing.sm }}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel={t('map.searchPlaceholder')}
                  onPress={() => setRouteSheetVisible(true)}
                  style={{
                    flex: 1,
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.sm,
                    paddingHorizontal: spacing.md,
                    minHeight: 48,
                    borderRadius: radii.pill,
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    ...cardShadow(colors.shadow),
                  }}
                >
                  <Ionicons name="search-outline" size={18} color={colors.textMuted} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="tiny" color={colors.textFaint}>
                      {t('map.searchPlaceholder')}
                    </AppText>
                    <AppText variant="label" numberOfLines={1}>
                      {selectedRoute ? `${selectedRoute.code} · ${selectedRoute.name}` : t('map.chooseRoute')}
                    </AppText>
                  </View>
                  <Ionicons name="chevron-down" size={16} color={colors.textMuted} />
                </Pressable>
                <IconButton
                  icon="locate-outline"
                  label={t('home.yourLocation')}
                  onPress={() => void locate()}
                  style={{
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    ...cardShadow(colors.shadow),
                  }}
                />
                <IconButton
                  icon="refresh-outline"
                  label={t('common.refresh')}
                  onPress={() => void refresh()}
                  style={{
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    ...cardShadow(colors.shadow),
                  }}
                />
                <IconButton
                  icon="notifications-outline"
                  label={t('common.notifications')}
                  onPress={() => navigation.navigate('Notifications')}
                  style={{
                    backgroundColor: colors.surface,
                    borderWidth: 1,
                    borderColor: colors.border,
                    ...cardShadow(colors.shadow),
                  }}
                />
              </View>

              <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
                {routes.map((item) => (
                  <RouteChip
                    key={item.id}
                    code={item.code}
                    color={item.color}
                    selected={item.id === routeId}
                    onPress={() => {
                      setRouteId(item.id);
                      setStopId(null);
                    }}
                  />
                ))}
              </ScrollView>

              {unreadAnnouncements > 0 ? (
                <Pressable
                  accessibilityRole="button"
                  onPress={() => navigation.navigate('Announcements')}
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.sm,
                    padding: spacing.md,
                    borderRadius: radii.md,
                    backgroundColor: colors.infoSoft,
                    borderWidth: 1,
                    borderColor: colors.info,
                    ...cardShadow(colors.shadow),
                  }}
                >
                  <Ionicons name="megaphone-outline" size={18} color={colors.info} />
                  <AppText variant="caption" color={colors.info} style={{ flex: 1 }} numberOfLines={1}>
                    {t('announcements.unread', { count: unreadAnnouncements })}
                  </AppText>
                  <Ionicons name="chevron-forward" size={16} color={colors.info} />
                </Pressable>
              ) : null}

              {!online ? (
                <View
                  accessibilityRole="alert"
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.sm,
                    padding: spacing.md,
                    borderRadius: radii.md,
                    backgroundColor: colors.warningSoft,
                    ...cardShadow(colors.shadow),
                  }}
                >
                  <Ionicons name="cloud-offline-outline" size={18} color={colors.warning} />
                  <AppText variant="caption" color={colors.warning} style={{ flex: 1 }}>
                    {t('duty.offlineBanner')}
                  </AppText>
                </View>
              ) : null}
              {error ? <ErrorBanner message={error} onRetry={() => void refresh()} /> : null}
              {locationNote ? <ErrorBanner message={locationNote} /> : null}
            </View>

            {loading && !live && routes.length > 0 ? (
              <View
                style={{
                  position: 'absolute',
                  left: spacing.md,
                  right: spacing.md,
                  top: '38%',
                  padding: spacing.lg,
                  borderRadius: radii.lg,
                  backgroundColor: colors.surface,
                  gap: spacing.sm,
                  ...cardShadow(colors.shadow),
                }}
              >
                <Skeleton width="60%" height={18} />
                <Skeleton width="100%" height={12} />
                <Skeleton width="80%" height={12} />
              </View>
            ) : null}

            {routes.length === 0 && !loading ? (
              <View
                style={{
                  position: 'absolute',
                  left: spacing.md,
                  right: spacing.md,
                  top: '32%',
                  padding: spacing.lg,
                  borderRadius: radii.lg,
                  backgroundColor: colors.surface,
                  ...cardShadow(colors.shadow),
                }}
              >
                <EmptyState
                  icon="git-branch-outline"
                  title={t('home.noRoute')}
                  body={t('home.noRouteBody')}
                />
                <Button label={t('common.retry')} onPress={() => void refresh()} full />
              </View>
            ) : null}

            {routes.length > 0 ? (
              <View
                style={{
                  position: 'absolute',
                  left: 0,
                  right: 0,
                  bottom: 0,
                  maxHeight: '56%',
                  backgroundColor: colors.bgElevated,
                  borderTopLeftRadius: radii.xl,
                  borderTopRightRadius: radii.xl,
                  paddingTop: spacing.sm,
                  ...cardShadow(colors.shadow),
                }}
              >
                <View
                  style={{
                    alignSelf: 'center',
                    width: spacing.xxl,
                    height: spacing.xs,
                    borderRadius: radii.pill,
                    backgroundColor: colors.borderStrong,
                  }}
                />
                <View
                  style={{
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: spacing.sm,
                    paddingHorizontal: spacing.lg,
                    paddingTop: spacing.sm,
                    paddingBottom: spacing.sm,
                  }}
                >
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="tiny" color={colors.textMuted}>
                      {t('map.routeStops')}
                    </AppText>
                    <AppText variant="heading" numberOfLines={1}>
                      {selectedRoute?.name ?? t('map.chooseRoute')}
                    </AppText>
                    {newestUpdate ? (
                      <AppText variant="tiny" color={colors.textFaint}>
                        {t('home.lastUpdated', { time: relativeTime(newestUpdate, now) })}
                      </AppText>
                    ) : null}
                  </View>
                  <Badge
                    label={t('map.liveJeeps', { count: jeepneys.length })}
                    tone={jeepneys.length > 0 ? 'green' : 'slate'}
                    icon="radio"
                  />
                  <IconButton
                    icon={favoriteRoute ? 'heart' : 'heart-outline'}
                    label={favoriteRoute ? t('home.unfavoriteRoute') : t('home.favoriteRoute')}
                    onPress={() => void toggleFavorite()}
                  />
                </View>

                <ScrollView
                  style={{ paddingHorizontal: spacing.lg }}
                  contentContainerStyle={{ gap: spacing.sm, paddingBottom: spacing.xxl }}
                  showsVerticalScrollIndicator={false}
                >
                  <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: spacing.sm }}>
                    <Pressable
                      accessibilityRole="button"
                      accessibilityState={{ selected: stopId === null }}
                      onPress={() => setStopId(null)}
                      style={{
                        paddingHorizontal: spacing.md,
                        paddingVertical: spacing.sm,
                        borderRadius: radii.pill,
                        backgroundColor: stopId === null ? colors.primary : colors.surface,
                        borderWidth: 1,
                        borderColor: stopId === null ? colors.primary : colors.border,
                      }}
                    >
                      <AppText
                        variant="caption"
                        weight="700"
                        color={stopId === null ? colors.primaryText : colors.textMuted}
                      >
                        {t('common.all')}
                      </AppText>
                    </Pressable>
                    {(selectedRoute?.stops ?? []).map((stop) => {
                      const selected = stop.id === stopId;
                      return (
                        <Pressable
                          key={stop.id}
                          accessibilityRole="button"
                          accessibilityState={{ selected }}
                          onPress={() => setStopId(selected ? null : stop.id)}
                          style={{
                            paddingHorizontal: spacing.md,
                            paddingVertical: spacing.sm,
                            borderRadius: radii.pill,
                            backgroundColor: selected ? colors.primary : colors.surface,
                            borderWidth: 1,
                            borderColor: selected ? colors.primary : colors.border,
                          }}
                        >
                          <AppText
                            variant="caption"
                            weight="700"
                            color={selected ? colors.primaryText : colors.textMuted}
                          >
                            {stop.name}
                          </AppText>
                        </Pressable>
                      );
                    })}
                  </ScrollView>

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

                  {jeepList.length === 0 ? (
                    <Card style={{ gap: spacing.sm }}>
                      <EmptyState
                        icon="bus-outline"
                        title={t('map.noJeeps')}
                        body={t('map.noJeepsBody')}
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
                    <FlatList
                      data={jeepList}
                      keyExtractor={(item) => item.jeepneyId}
                      scrollEnabled={false}
                      removeClippedSubviews
                      initialNumToRender={5}
                      windowSize={7}
                      contentContainerStyle={{ gap: spacing.sm }}
                      renderItem={({ item }) => (
                        <JeepneyCard
                          jeepney={item}
                          compact
                          showEta={Boolean(stopId)}
                          etaStopName={selectedStop?.name}
                          onPress={() => setSelectedJeepId(item.jeepneyId)}
                        />
                      )}
                    />
                  )}

                  {live?.typicalTrip ? (
                    <Card style={{ backgroundColor: colors.surfaceAlt }}>
                      <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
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
                </ScrollView>
              </View>
            ) : null}
          </>
        )}
      </View>

      <ModalSheet
        visible={routeSheetVisible}
        onClose={() => setRouteSheetVisible(false)}
        title={t('map.chooseRoute')}
      >
        <Input
          value={routeQuery}
          onChangeText={setRouteQuery}
          placeholder={t('map.searchPlaceholder')}
          leftIcon="search-outline"
        />
        {filteredRoutes.length === 0 ? (
          <EmptyState icon="search-outline" title={t('common.noneFound')} />
        ) : (
          <FlatList
            data={filteredRoutes}
            keyExtractor={(item) => item.id}
            style={{ maxHeight: 360 }}
            removeClippedSubviews
            initialNumToRender={8}
            windowSize={7}
            contentContainerStyle={{ gap: spacing.sm }}
            renderItem={({ item }) => (
              <Pressable
                accessibilityRole="button"
                accessibilityState={{ selected: item.id === routeId }}
                onPress={() => {
                  setRouteId(item.id);
                  setStopId(null);
                  setRouteSheetVisible(false);
                }}
                style={{
                  flexDirection: 'row',
                  alignItems: 'center',
                  gap: spacing.sm,
                  padding: spacing.md,
                  borderRadius: radii.md,
                  backgroundColor: item.id === routeId ? colors.primarySoft : colors.surfaceAlt,
                  borderWidth: 1,
                  borderColor: item.id === routeId ? colors.primary : colors.border,
                }}
              >
                <RouteChip code={item.code} color={item.color} />
                <View style={{ flex: 1, gap: 2 }}>
                  <AppText variant="label" numberOfLines={1}>{item.name}</AppText>
                  <AppText variant="tiny" color={colors.textMuted} numberOfLines={1}>
                    {item.origin} → {item.destination}
                  </AppText>
                </View>
                {item.id === routeId ? (
                  <Ionicons name="checkmark-circle" size={20} color={colors.primary} />
                ) : null}
              </Pressable>
            )}
          />
        )}
      </ModalSheet>

      <ModalSheet
        visible={selectedJeepney !== null}
        onClose={() => setSelectedJeepId(null)}
        title={t('map.jeepDetails')}
      >
        {selectedJeepney ? (
          <View style={{ gap: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <AppText variant="heading" style={{ flex: 1 }}>
                {selectedJeepney.plateNo}
              </AppText>
              {selectedJeepney.routeCode ? (
                <RouteChip code={selectedJeepney.routeCode} color={selectedJeepney.routeColor} />
              ) : null}
              <StatusPill status={selectedJeepney.driverStatus} />
            </View>
            <View
              style={{
                padding: spacing.lg,
                borderRadius: radii.lg,
                backgroundColor: colors.primarySoft,
                gap: spacing.xs,
              }}
            >
              <AppText variant="tiny" color={colors.primary}>
                {selectedStop ? t('home.etaTo', { stop: selectedStop.name }) : t('map.searchHint')}
              </AppText>
              {selectedJeepney.eta && selectedStop ? (
                <AppText variant="display" color={colors.primary} weight="800">
                  {formatEta(selectedJeepney.eta.etaMinutes)}
                </AppText>
              ) : (
                <AppText variant="label" color={colors.primary}>
                  {t('map.etaMissing')}
                </AppText>
              )}
            </View>
            <View style={{ flexDirection: 'row', gap: spacing.sm }}>
              <StatTile
                label={t('common.seatCount')}
                value={
                  selectedJeepney.seatAvailability === null
                    ? t('common.unknown')
                    : `${selectedJeepney.seatAvailability}/${selectedJeepney.capacity}`
                }
                tone={selectedJeepney.seatAvailability === 0 ? 'red' : 'green'}
              />
              <StatTile
                label={t('common.distance')}
                value={
                  selectedJeepney.distanceKm === undefined
                    ? t('common.na')
                    : formatDistance(selectedJeepney.distanceKm)
                }
                tone="blue"
              />
            </View>
            <AppText variant="tiny" color={colors.textFaint}>
              {t('home.lastUpdated', { time: relativeTime(selectedJeepney.recordedAt, now) })}
            </AppText>
            <Button
              label={t('map.openJeep')}
              icon="navigate-outline"
              full
              onPress={() => {
                setSelectedJeepId(null);
                navigation.navigate('Track', {
                  jeepneyId: selectedJeepney.jeepneyId,
                  routeId: selectedJeepney.routeId ?? routeId ?? undefined,
                });
              }}
            />
          </View>
        ) : null}
      </ModalSheet>

      <MapIntro
        visible={introVisible}
        step={introStep}
        onStepChange={setIntroStep}
        onSkip={() => closeIntro()}
        onEnableLocation={() => closeIntro(true)}
      />

      {loading && !live && routes.length === 0 && !dataSaver ? (
        <View
          style={{
            position: 'absolute',
            left: 0,
            right: 0,
            top: 0,
            bottom: 0,
            backgroundColor: colors.overlay,
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <Spinner label={t('common.loading')} />
        </View>
      ) : null}
      {refreshing ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: spacing.sm,
            alignSelf: 'center',
            paddingHorizontal: spacing.md,
            paddingVertical: spacing.xs,
            borderRadius: radii.pill,
            backgroundColor: colors.surface,
            ...cardShadow(colors.shadow),
          }}
        >
          <Spinner label={t('common.loading')} />
        </View>
      ) : null}
    </Screen>
  );
}
