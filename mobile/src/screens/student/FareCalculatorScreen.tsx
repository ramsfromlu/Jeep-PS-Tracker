import { useEffect, useMemo, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import type { Route } from '../../types/api';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';
import { contrastText, radii, spacing } from '../../theme/theme';
import {
  AppText,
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
import { ScreenHeader } from '../../components/Header';
import type { RootStackParamList } from '../../navigation/types';

type PassengerType = 'regular' | 'student' | 'pwd' | 'senior';

export function FareCalculatorScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t } = useI18n();
  const { colors } = useTheme();

  const [routes, setRoutes] = useState<Route[]>([]);
  const [routeId, setRouteId] = useState<string | null>(null);
  const [fromStopId, setFromStopId] = useState<string | null>(null);
  const [toStopId, setToStopId] = useState<string | null>(null);
  const [passengerType, setPassengerType] = useState<PassengerType>('regular');
  const [loading, setLoading] = useState(true);
  const [calculating, setCalculating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<{
    baseFare: number;
    stopsCount: number;
    perStopFare: number;
    subtotal: number;
    discountPct: number;
    discount: number;
    total: number;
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
    if (!route.stops.some((stop) => stop.id === fromStopId)) setFromStopId(route.stops[0]?.id ?? null);
    if (!route.stops.some((stop) => stop.id === toStopId)) setToStopId(route.stops.at(-1)?.id ?? null);
    setResult(null);
  }, [routeId]);

  async function calculate(): Promise<void> {
    if (!routeId || !fromStopId || !toStopId) return;
    if (fromStopId === toStopId) {
      setError(t('fare.sameStop'));
      return;
    }
    setCalculating(true);
    setError(null);
    try {
      const response = await api.fare.calculate({
        routeId,
        fromStopId,
        toStopId,
        passengerType,
      });
      setResult(response);
    } catch (caught) {
      setError(t(errorKey(caught)));
      setResult(null);
    } finally {
      setCalculating(false);
    }
  }

  if (loading) {
    return (
      <Screen>
        <ScreenHeader title={t('fare.title')} onBack={() => navigation.goBack()} />
        <Spinner label={t('common.loading')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        title={t('fare.title')}
        subtitle={t('fare.subtitle')}
        onBack={() => navigation.goBack()}
      />
      <ScrollScreen>
        {error ? <ErrorBanner message={error} /> : null}

        {routes.length === 0 ? (
          <EmptyState icon="cash-outline" title={t('fare.noRoutes')} />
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
                      {t('fare.from')}
                    </AppText>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                      {route.stops.map((stop) => {
                        const selected = stop.id === fromStopId;
                        return (
                          <AppText
                            key={stop.id}
                            onPress={() => setFromStopId(stop.id)}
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
                  </View>

                  <View style={{ gap: 6 }}>
                    <AppText variant="label" color={colors.textMuted}>
                      {t('fare.to')}
                    </AppText>
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
                      {route.stops.map((stop) => {
                        const selected = stop.id === toStopId;
                        return (
                          <AppText
                            key={stop.id}
                            onPress={() => setToStopId(stop.id)}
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
                  </View>

                  <View style={{ gap: 6 }}>
                    <AppText variant="label" color={colors.textMuted}>
                      {t('fare.passenger')}
                    </AppText>
                    <Segmented<PassengerType>
                      value={passengerType}
                      onChange={setPassengerType}
                      options={[
                        { value: 'regular', label: t('fare.regular') },
                        { value: 'student', label: t('fare.student') },
                        { value: 'pwd', label: t('fare.pwd') },
                        { value: 'senior', label: t('fare.senior') },
                      ]}
                    />
                  </View>

                  <Button
                    label={t('fare.calculate')}
                    onPress={() => void calculate()}
                    loading={calculating}
                    icon="calculator-outline"
                    full
                  />
                </Card>

                {result ? (
                  <>
                    <SectionHeader title={t('fare.breakdown')} icon="receipt-outline" />
                    <Card style={{ gap: spacing.sm }}>
                      <DetailRow
                        icon="flag-outline"
                        label={t('fare.baseFare')}
                        value={result.baseFare.toFixed(2)}
                      />
                      <DetailRow
                        icon="location-outline"
                        label={t('fare.perStop')}
                        value={`${result.stopsCount} × ${result.perStopFare.toFixed(2)}`}
                      />
                      <DetailRow
                        icon="receipt-outline"
                        label={t('fare.subtotal')}
                        value={result.subtotal.toFixed(2)}
                      />
                      <DetailRow
                        icon="pricetag-outline"
                        label={`${t('fare.discount')} (${result.discountPct}%)`}
                        value={`- ${result.discount.toFixed(2)}`}
                      />
                      <View
                        style={{
                          flexDirection: 'row',
                          alignItems: 'center',
                          justifyContent: 'space-between',
                          borderTopWidth: 1,
                          borderTopColor: colors.border,
                          paddingTop: spacing.sm,
                        }}
                      >
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <Ionicons name="cash" size={18} color={colors.success} />
                          <AppText variant="heading">{t('fare.total')}</AppText>
                        </View>
                        <AppText variant="title" color={colors.success}>
                          ₱{result.total.toFixed(2)}
                        </AppText>
                      </View>
                    </Card>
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
