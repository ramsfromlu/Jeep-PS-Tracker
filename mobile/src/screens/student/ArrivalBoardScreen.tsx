import { useCallback, useEffect, useState } from 'react';
import { RefreshControl } from 'react-native';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import type { LiveJeepney, Route, Stop } from '../../types/api';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/theme';
import {
  AppText,
  Button,
  Card,
  EmptyState,
  ErrorBanner,
  Screen,
  ScrollScreen,
  Spinner,
} from '../../components/ui';
import { ScreenHeader } from '../../components/Header';
import { JeepneyCard } from '../../components/JeepneyCard';
import type { RootStackParamList } from '../../navigation/types';

export function ArrivalBoardScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const params = useRoute<RouteProp<RootStackParamList, 'ArrivalBoard'>>().params;
  const { t } = useI18n();
  const { colors } = useTheme();

  const [route, setRoute] = useState<Route | null>(null);
  const [stop, setStop] = useState<Stop | null>(null);
  const [jeepneys, setJeepneys] = useState<LiveJeepney[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [subscribing, setSubscribing] = useState(false);

  const load = useCallback(async () => {
    if (!params.routeId || !params.stopId) return;
    try {
      const result = await api.routes.live(params.routeId, params.stopId);
      setRoute(result.route);
      setStop(result.selectedStop);
      setJeepneys(result.jeepneys);
      setError(null);
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [params.routeId, params.stopId, t]);

  useEffect(() => {
    void load();
    const timer = setInterval(() => void load(), 15000);
    return () => clearInterval(timer);
  }, [load]);

  async function refresh(): Promise<void> {
    setRefreshing(true);
    await load();
  }

  async function toggleSubscription(): Promise<void> {
    if (!params.routeId || subscribing) return;
    setSubscribing(true);
    try {
      await api.alerts.subscribe(params.routeId);
    } catch {
      // ignore
    } finally {
      setSubscribing(false);
    }
  }

  if (loading) {
    return (
      <Screen>
        <ScreenHeader title={t('arrival.title')} onBack={() => navigation.goBack()} />
        <Spinner label={t('common.loading')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        title={stop?.name ?? t('arrival.title')}
        subtitle={route ? `${route.code} · ${route.name}` : undefined}
        onBack={() => navigation.goBack()}
      />
      <ScrollScreen
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />
        }
      >
        {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

        {jeepneys.length === 0 ? (
          <Card style={{ gap: spacing.md }}>
            <EmptyState
              icon="bus-outline"
              title={t('arrival.noJeep')}
              body={t('arrival.noJeepBody')}
            />
            <Button
              label={t('arrival.notifyMe')}
              onPress={() => void toggleSubscription()}
              loading={subscribing}
              full
              icon="notifications-outline"
            />
          </Card>
        ) : (
          <>
            <AppText variant="caption" color={colors.textMuted}>
              {t('arrival.nextJeeps', { count: jeepneys.length })}
            </AppText>
            {jeepneys.map((jeepney) => (
              <JeepneyCard
                key={jeepney.jeepneyId}
                jeepney={jeepney}
                showEta
                etaStopName={stop?.name}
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
      </ScrollScreen>
    </Screen>
  );
}
