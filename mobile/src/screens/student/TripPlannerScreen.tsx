import { useCallback, useEffect, useMemo, useState } from 'react';
import { FlatList, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import type { LiveJeepney, Route } from '../../types/api';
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
import { ScreenHeader } from '../../components/Header';
import { JeepneyCard } from '../../components/JeepneyCard';
import { RouteStopTimeline } from '../../components/RouteStopTimeline';
import type { RootStackParamList } from '../../navigation/types';

interface FareEstimate {
  total: number;
  discount: number;
  discountPct: number;
}

function StopChips({
  stops,
  value,
  onChange,
}: {
  stops: Route['stops'];
  value: string | null;
  onChange: (id: string) => void;
}) {
  const { colors } = useTheme();
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
      {stops.map((stop) => {
        const selected = stop.id === value;
        return (
          <AppText
            key={stop.id}
            onPress={() => onChange(stop.id)}
            variant="caption"
            weight="600"
            color={selected ? colors.primaryText : colors.textMuted}
            style={{
              paddingHorizontal: 12,
              paddingVertical: 7,
              borderRadius: radii.pill,
              backgroundColor: selected ? colors.primary : colors.surface,
              borderWidth: 1,
              borderColor: selected ? colors.primary : colors.border,
              overflow: 'hidden',
            }}
          >
            {stop.name}
          </AppText>
        );
      })}
    </ScrollView>
  );
}

export function TripPlannerScreen({ isTab = false }: { isTab?: boolean } = {}) {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t } = useI18n();
  const { colors } = useTheme();

  const [routes, setRoutes] = useState<Route[]>([]);
  const [routeId, setRouteId] = useState<string | null>(null);
  const [fromStopId, setFromStopId] = useState<string | null>(null);
  const [toStopId, setToStopId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [planning, setPlanning] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    fromName: string;
    toName: string;
    stopsAway: number;
    jeepneys: LiveJeepney[];
    fare: FareEstimate | null;
  } | null>(null);

  useEffect(() => {
    let active = true;
    void api.routes
      .list()
      .then((list) => {
        if (!active) return;
        setRoutes(list);
        const first = list[0] ?? null;
        setRouteId(first?.id ?? null);
        setFromStopId(first?.stops[0]?.id ?? null);
        setToStopId(first?.stops.at(-1)?.id ?? null);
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
  }, [t]);

  const route = useMemo(() => routes.find((item) => item.id === routeId) ?? null, [routes, routeId]);

  useEffect(() => {
    if (!route) return;
    if (!route.stops.some((stop) => stop.id === fromStopId)) {
      setFromStopId(route.stops[0]?.id ?? null);
    }
    if (!route.stops.some((stop) => stop.id === toStopId)) {
      setToStopId(route.stops.at(-1)?.id ?? null);
    }
    setResult(null);
  }, [routeId]);

  const plan = useCallback(async () => {
    if (!route || !fromStopId || !toStopId) return;
    if (fromStopId === toStopId) {
      setError(t('tripPlanner.sameStop'));
      return;
    }
    setPlanning(true);
    setError(null);
    try {
      const fromIndex = route.stops.findIndex((stop) => stop.id === fromStopId);
      const toIndex = route.stops.findIndex((stop) => stop.id === toStopId);
      const live = await api.routes.live(route.id, toStopId).catch(() => null);
      const fare = await api.fare
        .calculate({
          routeId: route.id,
          fromStopId,
          toStopId,
          passengerType: 'regular',
        })
        .catch(() => null);
      setResult({
        fromName: route.stops[fromIndex]?.name ?? '',
        toName: route.stops[toIndex]?.name ?? '',
        stopsAway: Math.abs(toIndex - fromIndex),
        jeepneys: live?.jeepneys ?? [],
        fare: fare ? { total: fare.total, discount: fare.discount, discountPct: fare.discountPct } : null,
      });
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setPlanning(false);
    }
  }, [route, fromStopId, toStopId, t]);

  if (loading) {
    return (
      <Screen>
        <ScreenHeader title={t('tripPlanner.title')} onBack={isTab ? undefined : () => navigation.goBack()} />
        <Spinner label={t('common.loading')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        title={t('tripPlanner.title')}
        subtitle={isTab ? t('routes.timelineBody') : t('tripPlanner.subtitle')}
        onBack={isTab ? undefined : () => navigation.goBack()}
      />
      <ScrollScreen>
        {error ? <ErrorBanner message={error} /> : null}

        {routes.length === 0 ? (
          <EmptyState icon="git-branch-outline" title={t('tripPlanner.noRoutes')} />
        ) : (
          <>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              {routes.map((item) => {
                const selected = item.id === routeId;
                return (
                  <AppText
                    key={item.id}
                    onPress={() => setRouteId(item.id)}
                    variant="caption"
                    weight="800"
                    color={selected ? contrastText(item.color) : colors.text}
                    style={{
                      paddingHorizontal: 12,
                      paddingVertical: 8,
                      borderRadius: radii.pill,
                      backgroundColor: selected ? item.color : colors.surface,
                      borderWidth: 1,
                      borderColor: selected ? item.color : colors.border,
                      overflow: 'hidden',
                    }}
                  >
                    {item.code}
                  </AppText>
                );
              })}
            </ScrollView>

            {route ? (
              <>
                <Card style={{ gap: spacing.md }}>
                  <View style={{ gap: 6 }}>
                    <AppText variant="label" color={colors.textMuted}>
                      {t('tripPlanner.from')}
                    </AppText>
                    <StopChips stops={route.stops} value={fromStopId} onChange={setFromStopId} />
                  </View>
                  <View style={{ gap: 6 }}>
                    <AppText variant="label" color={colors.textMuted}>
                      {t('tripPlanner.to')}
                    </AppText>
                    <StopChips stops={route.stops} value={toStopId} onChange={setToStopId} />
                  </View>
                  <Button
                    label={t('tripPlanner.plan')}
                    onPress={() => void plan()}
                    loading={planning}
                    icon="navigate-outline"
                    full
                  />
                </Card>

                <RouteStopTimeline
                  stops={route.stops}
                  fromStopId={fromStopId}
                  toStopId={toStopId}
                  routeColor={route.color}
                  onSelectStop={(id) => {
                    if (id !== fromStopId) setToStopId(id);
                  }}
                />

                {result ? (
                  <Card style={{ gap: spacing.sm }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
                      <Ionicons name="git-compare-outline" size={18} color={colors.primary} />
                      <AppText variant="heading" style={{ flex: 1 }}>
                        {result.fromName} → {result.toName}
                      </AppText>
                    </View>
                    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
                      <Badge
                        label={t('tripPlanner.stopsAway', { count: result.stopsAway })}
                        tone="teal"
                        icon="location-outline"
                      />
                      {result.fare ? (
                        <Badge
                          label={t('tripPlanner.fareEstimate', { fare: result.fare.total.toFixed(2) })}
                          tone="green"
                          icon="cash-outline"
                        />
                      ) : null}
                    </View>
                    {result.fare ? (
                      <Button
                        label={t('tripPlanner.openFare')}
                        variant="ghost"
                        size="sm"
                        icon="calculator-outline"
                        onPress={() => navigation.navigate('FareCalculator')}
                      />
                    ) : null}
                  </Card>
                ) : null}

                {result ? (
                  <>
                    <SectionHeader
                      title={
                        result.jeepneys.length > 0
                          ? t('tripPlanner.liveJeeps', { count: result.jeepneys.length })
                          : t('tripPlanner.noLive')
                      }
                      icon="bus-outline"
                    />
                    {result.jeepneys.length === 0 ? (
                      <EmptyState icon="bus-outline" title={t('tripPlanner.noLiveBody')} />
                    ) : (
                      <FlatList
                        data={result.jeepneys}
                        keyExtractor={(item) => item.jeepneyId}
                        scrollEnabled={false}
                        removeClippedSubviews
                        initialNumToRender={5}
                        windowSize={7}
                        contentContainerStyle={{ gap: spacing.sm }}
                        renderItem={({ item: jeepney }) => (
                          <JeepneyCard
                            jeepney={jeepney}
                            showEta
                            etaStopName={result.toName}
                            onPress={() =>
                              navigation.navigate('Track', {
                                jeepneyId: jeepney.jeepneyId,
                                routeId: jeepney.routeId ?? undefined,
                              })
                            }
                          />
                        )}
                      />
                    )}
                  </>
                ) : null}
              </>
            ) : null}
          </>
        )}
      </ScrollScreen>
    </Screen>
  );
}
