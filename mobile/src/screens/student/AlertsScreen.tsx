import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect } from '@react-navigation/native';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import { relativeTime } from '../../lib/format';
import type { Route, RouteSubscription, StopAlert } from '../../types/api';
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
  Input,
  ModalSheet,
  OptionList,
  Screen,
  ScrollScreen,
  SectionHeader,
  Spinner,
} from '../../components/ui';
import { RoutePill, ScreenHeader } from '../../components/Header';

export function AlertsScreen() {
  const { t } = useI18n();
  const { colors } = useTheme();

  const [stopAlerts, setStopAlerts] = useState<StopAlert[]>([]);
  const [subscriptions, setSubscriptions] = useState<RouteSubscription[]>([]);
  const [routes, setRoutes] = useState<Route[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const [alertModal, setAlertModal] = useState(false);
  const [routeId, setRouteId] = useState<string | null>(null);
  const [stopId, setStopId] = useState<string | null>(null);
  const [radius, setRadius] = useState('300');
  const [saving, setSaving] = useState(false);

  const [subModal, setSubModal] = useState(false);
  const [subRouteId, setSubRouteId] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [alerts, subs, routeList] = await Promise.all([
        api.alerts.stopAlerts(),
        api.alerts.subscriptions(),
        api.routes.list(),
      ]);
      setStopAlerts(alerts);
      setSubscriptions(subs);
      setRoutes(routeList);
      setError(null);
      setRouteId((current) => current ?? routeList[0]?.id ?? null);
      setSubRouteId(
        (current) =>
          current ?? routeList.find((route) => !subs.some((sub) => sub.routeId === route.id))?.id ?? null,
      );
    } catch (caught) {
      setError(`${t('alerts.loadError')} ${t(errorKey(caught))}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 3500);
    return () => clearTimeout(timer);
  }, [notice]);

  const selectedRoute = useMemo(
    () => routes.find((route) => route.id === routeId) ?? null,
    [routes, routeId],
  );
  const subRoute = useMemo(
    () => routes.find((route) => route.id === subRouteId) ?? null,
    [routes, subRouteId],
  );

  async function refresh(): Promise<void> {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function addAlert(): Promise<void> {
    if (!routeId || !stopId || saving) return;
    const parsed = Number(radius);
    if (!Number.isFinite(parsed) || parsed < 50 || parsed > 3000) {
      setError(t('alerts.radiusHint'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      setStopAlerts(await api.alerts.addStopAlert({ routeId, stopId, radiusMeters: Math.round(parsed) }));
      setAlertModal(false);
      setNotice(t('alerts.created'));
    } catch (caught) {
      setError(`${t('alerts.saveError')} ${t(errorKey(caught))}`);
    } finally {
      setSaving(false);
    }
  }

  async function removeAlert(alert: StopAlert): Promise<void> {
    Alert.alert(t('alerts.deleted'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.delete'),
        style: 'destructive',
        onPress: () => {
          void api.alerts
            .removeStopAlert(alert.id)
            .then((next) => {
              setStopAlerts(next);
              setNotice(t('alerts.deleted'));
            })
            .catch((caught) => setError(t(errorKey(caught))));
        },
      },
    ]);
  }

  async function addSubscription(): Promise<void> {
    if (!subRouteId || saving) return;
    setSaving(true);
    setError(null);
    try {
      setSubscriptions(await api.alerts.subscribe(subRouteId));
      setSubModal(false);
      setNotice(t('alerts.createdSub'));
      setSubRouteId(null);
    } catch (caught) {
      setError(`${t('alerts.saveError')} ${t(errorKey(caught))}`);
    } finally {
      setSaving(false);
    }
  }

  async function removeSubscription(sub: RouteSubscription): Promise<void> {
    try {
      setSubscriptions(await api.alerts.unsubscribe(sub.routeId));
      setNotice(t('alerts.deletedSub'));
    } catch (caught) {
      setError(t(errorKey(caught)));
    }
  }

  return (
    <Screen>
      <ScreenHeader title={t('alerts.title')} subtitle={t('alerts.subtitle')} />
      {loading ? (
        <Spinner label={t('common.loading')} />
      ) : (
        <ScrollScreen
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />
          }
        >
          {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
          {notice ? (
            <View
              style={{
                backgroundColor: colors.successSoft,
                borderRadius: radii.md,
                padding: spacing.md,
                flexDirection: 'row',
                alignItems: 'center',
                gap: spacing.sm,
              }}
            >
              <Ionicons name="checkmark-circle" size={18} color={colors.success} />
              <AppText variant="caption" color={colors.success} style={{ flex: 1 }}>
                {notice}
              </AppText>
            </View>
          ) : null}

          <SectionHeader
            title={t('alerts.stopAlerts')}
            icon="location-outline"
            actionLabel={t('alerts.add')}
            onAction={() => setAlertModal(true)}
          />

          {stopAlerts.length === 0 ? (
            <Card>
              <EmptyState
                icon="notifications-outline"
                title={t('alerts.emptyStops')}
                body={t('alerts.emptyStopsBody')}
                actionLabel={t('alerts.add')}
                onAction={() => setAlertModal(true)}
              />
            </Card>
          ) : (
            stopAlerts.map((alert) => (
              <Card key={alert.id} style={{ padding: spacing.md }}>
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
                    <Ionicons name="location" size={19} color={colors.primary} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <AppText variant="body" weight="700" numberOfLines={1}>
                      {alert.stopName}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted} numberOfLines={1}>
                      {alert.routeName} · {alert.radiusMeters} m
                    </AppText>
                  </View>
                  <Pressable
                    onPress={() => void removeAlert(alert)}
                    hitSlop={8}
                    accessibilityLabel={t('common.delete')}
                  >
                    <Ionicons name="trash-outline" size={20} color={colors.textFaint} />
                  </Pressable>
                </View>
                <AppText variant="tiny" color={colors.textFaint}>
                  {alert.lastNotifiedAt
                    ? t('alerts.lastNotified', { time: relativeTime(alert.lastNotifiedAt) })
                    : t('alerts.neverNotified')}
                </AppText>
              </Card>
            ))
          )}

          <SectionHeader
            title={t('alerts.subscriptions')}
            icon="radio-outline"
            actionLabel={t('alerts.subscribe')}
            onAction={() => setSubModal(true)}
          />

          {subscriptions.length === 0 ? (
            <Card>
              <EmptyState
                icon="bus-outline"
                title={t('alerts.emptySubs')}
                body={t('alerts.emptySubsBody')}
                actionLabel={t('alerts.subscribe')}
                onAction={() => setSubModal(true)}
              />
            </Card>
          ) : (
            subscriptions.map((sub) => (
              <Card key={sub.id} style={{ padding: spacing.md }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <RoutePill code={sub.routeCode} color={sub.routeColor} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="body" weight="700" numberOfLines={1}>
                      {sub.routeName}
                    </AppText>
                    <AppText variant="caption" color={colors.textMuted}>
                      {sub.isActiveNow
                        ? t('favorites.activeNow', { count: sub.activeJeepneys })
                        : t('alerts.noActive')}
                    </AppText>
                  </View>
                  <Badge
                    label={sub.isActiveNow ? t('alerts.activeNow') : t('favorites.notOnDuty')}
                    tone={sub.isActiveNow ? 'green' : 'slate'}
                  />
                  <Button
                    label={t('alerts.unsubscribe')}
                    size="sm"
                    variant="ghost"
                    onPress={() => void removeSubscription(sub)}
                  />
                </View>
              </Card>
            ))
          )}
        </ScrollScreen>
      )}

      <ModalSheet
        visible={alertModal}
        onClose={() => setAlertModal(false)}
        title={t('alerts.addTitle')}
        footer={
          <Button
            label={t('alerts.add')}
            onPress={() => void addAlert()}
            loading={saving}
            disabled={!stopId}
            full
            icon="notifications-outline"
          />
        }
      >
        <AppText variant="label" color={colors.textMuted}>
          {t('alerts.route')}
        </AppText>
        <OptionList
          options={routes.map((route) => ({
            value: route.id,
            label: `${route.code} · ${route.name}`,
            detail: `${route.origin} → ${route.destination}`,
          }))}
          value={routeId}
          onChange={(value) => {
            setRouteId(value);
            setStopId(null);
          }}
        />
        <AppText variant="label" color={colors.textMuted}>
          {t('alerts.stop')}
        </AppText>
        <OptionList
          options={(selectedRoute?.stops ?? []).map((stop) => ({
            value: stop.id,
            label: stop.name,
          }))}
          value={stopId}
          onChange={setStopId}
        />
        <Input
          label={t('alerts.radius')}
          value={radius}
          onChangeText={setRadius}
          keyboardType="number-pad"
          hint={t('alerts.radiusHint')}
          leftIcon="resize-outline"
        />
      </ModalSheet>

      <ModalSheet
        visible={subModal}
        onClose={() => setSubModal(false)}
        title={t('alerts.addSubTitle')}
        footer={
          <Button
            label={t('alerts.subscribe')}
            onPress={() => void addSubscription()}
            loading={saving}
            disabled={!subRouteId}
            full
            icon="notifications"
          />
        }
      >
        {routes.filter((route) => !subscriptions.some((sub) => sub.routeId === route.id)).length === 0 ? (
          <EmptyState icon="checkmark-done-outline" title={t('alerts.notifying')} />
        ) : (
          <OptionList
            options={routes
              .filter((route) => !subscriptions.some((sub) => sub.routeId === route.id))
              .map((route) => ({
                value: route.id,
                label: `${route.code} · ${route.name}`,
                detail: `${route.origin} → ${route.destination}`,
              }))}
            value={subRouteId}
            onChange={setSubRouteId}
          />
        )}
        {subRoute ? (
          <AppText variant="caption" color={colors.textMuted}>
            {subRoute.name}
          </AppText>
        ) : null}
      </ModalSheet>
    </Screen>
  );
}


