import { useCallback, useEffect, useState } from 'react';
import { Alert, Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import * as Location from 'expo-location';
import NetInfo from '@react-native-community/netinfo';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import { relativeTime, statusKey, statusTone } from '../../lib/format';
import {
  flushQueue,
  getQueueCount,
  getTrackingMode,
  getLastKnownPoint,
  startTracking,
  stopTracking,
  type TrackingMode,
} from '../../lib/background-location';
import type { Driver, DriverMe, Trip } from '../../types/api';
import { useAuth } from '../../context/AuthContext';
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
  Spinner,
  Stepper,
} from '../../components/ui';
import { ScreenHeader } from '../../components/Header';
import type { RootStackParamList } from '../../navigation/types';

export function DutyScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { logout } = useAuth();
  const { t } = useI18n();
  const { colors } = useTheme();

  const [me, setMe] = useState<DriverMe | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [seats, setSeats] = useState(0);
  const [trackingMode, setTrackingMode] = useState<TrackingMode>(getTrackingMode());
  const [queueCount, setQueueCount] = useState(0);
  const [lastFix, setLastFix] = useState<string | null>(null);
  const [foregroundGranted, setForegroundGranted] = useState(false);
  const [backgroundGranted, setBackgroundGranted] = useState(false);
  const [online, setOnline] = useState(true);
  const [activeTrip, setActiveTrip] = useState<Trip | null>(null);

  const driver = me?.driver ?? null;
  const isOnDuty = driver?.status !== 'offline' && driver?.status !== undefined;
  const isApproved = driver?.isApproved ?? false;
  const jeepney = driver?.jeepney ?? null;

  const load = useCallback(async () => {
    try {
      const result = await api.drivers.me();
      setMe(result);
      setActiveTrip(result.activeTrip);
      setSeats(result.driver.seatAvailability ?? result.driver.jeepney?.capacity ?? 0);
      setError(null);
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setLoading(false);
    }
  }, []);

  const refreshPermissions = useCallback(async () => {
    try {
      const foreground = await Location.getForegroundPermissionsAsync();
      const background = await Location.getBackgroundPermissionsAsync();
      setForegroundGranted(foreground.status === 'granted');
      setBackgroundGranted(background.status === 'granted');
    } catch {
      setForegroundGranted(false);
      setBackgroundGranted(false);
    }
  }, []);

  const refreshQueue = useCallback(async () => {
    setQueueCount(await getQueueCount());
    const point = await getLastKnownPoint();
    setLastFix(point?.recordedAt ?? driver?.lastSeenAt ?? null);
    setTrackingMode(getTrackingMode());
  }, [driver?.lastSeenAt]);

  useFocusEffect(
    useCallback(() => {
      void load();
      void refreshPermissions();
      void refreshQueue();
    }, [load, refreshPermissions, refreshQueue]),
  );

  useEffect(() => {
    const unsubscribe = NetInfo.addEventListener((state) => {
      setOnline(Boolean(state.isConnected));
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    const timer = setInterval(() => {
      void refreshQueue();
    }, 15000);
    return () => clearInterval(timer);
  }, [refreshQueue]);


  async function refresh(): Promise<void> {
    setRefreshing(true);
    await load();
    await refreshPermissions();
    await refreshQueue();
    setRefreshing(false);
  }

  async function changeDuty(nextStatus: Driver['status']): Promise<void> {
    if (!driver || !jeepney || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.drivers.duty({
        status: nextStatus,
        jeepneyId: jeepney.id,
        seatAvailability: seats,
      });
      setMe(result);
      setActiveTrip(result.activeTrip);
      if (nextStatus === 'offline') {
        await stopTracking();
        setTrackingMode('off');
        setNotice(t('duty.offlineDone'));
      } else {
        const tracking = await startTracking();
        setTrackingMode(tracking.mode);
        await flushQueue();
        await refreshQueue();
        if (!tracking.backgroundGranted) {
          setNotice(t('duty.gpsForeground'));
        } else {
          setNotice(t('duty.gpsActive'));
        }
      }
    } catch (caught) {
      setError(`${t('duty.shareError')} ${t(errorKey(caught))}`);
    } finally {
      setBusy(false);
    }
  }

  async function updateSeats(): Promise<void> {
    if (!driver || !isOnDuty || busy) return;
    setBusy(true);
    setError(null);
    try {
      const result = await api.drivers.duty({
        status: driver.status,
        jeepneyId: jeepney?.id ?? undefined,
        seatAvailability: seats,
      });
      setMe(result);
      setNotice(t('duty.seatsUpdated'));
    } catch (caught) {
      setError(`${t('duty.shareError')} ${t(errorKey(caught))}`);
    } finally {
      setBusy(false);
    }
  }

  async function syncQueue(): Promise<void> {
    const uploaded = await flushQueue();
    await refreshQueue();
    if (uploaded > 0) setNotice(t('duty.synced', { count: uploaded }));
  }

  async function requestPermissions(): Promise<void> {
    try {
      await Location.requestForegroundPermissionsAsync();
      await Location.requestBackgroundPermissionsAsync();
      await refreshPermissions();
    } catch {
      await refreshPermissions();
    }
  }

  async function sendSos(): Promise<void> {
    const confirmed = await new Promise<boolean>((resolve) => {
      Alert.alert(t('duty.sosTitle'), t('duty.sosBody'), [
        { text: t('common.cancel'), style: 'cancel', onPress: () => resolve(false) },
        { text: t('duty.sos'), style: 'destructive', onPress: () => resolve(true) },
      ]);
    });
    if (!confirmed) return;
    try {
      let lat: number | undefined;
      let lng: number | undefined;
      try {
        const position = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
        lat = position.coords.latitude;
        lng = position.coords.longitude;
      } catch {
        // Send without coordinates.
      }
      await api.sos.raise({ lat, lng, message: t('duty.sosBody') });
      setNotice(t('duty.sosSent'));
    } catch (caught) {
      setError(`${t('duty.sosError')} ${t(errorKey(caught))}`);
    }
  }

  if (loading && !me) {
    return (
      <Screen>
        <ScreenHeader title={t('duty.title')} />
        <Spinner label={t('common.loading')} />
      </Screen>
    );
  }

  if (!driver) {
    return (
      <Screen>
        <ScreenHeader title={t('duty.title')} />
        <ScrollScreen>
          <EmptyState icon="person-outline" title={t('common.loading')} />
        </ScrollScreen>
      </Screen>
    );
  }

  if (!isApproved) {
    return (
      <Screen>
        <ScreenHeader title={t('duty.title')} />
        <ScrollScreen>
          <Card style={{ backgroundColor: colors.warningSoft, gap: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <Ionicons name="hourglass-outline" size={22} color={colors.warning} />
              <AppText variant="heading" color={colors.warning}>
                {t('duty.pendingTitle')}
              </AppText>
            </View>
            <AppText variant="caption" color={colors.warning}>
              {t('duty.pendingBody')}
            </AppText>
          </Card>
          <Button label={t('common.logout')} onPress={() => void logout()} variant="secondary" full />
        </ScrollScreen>
      </Screen>
    );
  }

  if (!jeepney) {
    return (
      <Screen>
        <ScreenHeader title={t('duty.title')} />
        <ScrollScreen>
          <Card style={{ backgroundColor: colors.dangerSoft, gap: spacing.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
              <Ionicons name="bus-outline" size={22} color={colors.danger} />
              <AppText variant="heading" color={colors.danger}>
                {t('duty.noJeepneyTitle')}
              </AppText>
            </View>
            <AppText variant="caption" color={colors.danger}>
              {t('duty.noJeepneyBody')}
            </AppText>
          </Card>
          <Button label={t('common.logout')} onPress={() => void logout()} variant="secondary" full />
        </ScrollScreen>
      </Screen>
    );
  }

  return (
    <Screen>
      {isOnDuty ? (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.sm,
            backgroundColor: colors.success,
          }}
        >
          <Ionicons name="radio" size={18} color={colors.successText} />
          <AppText variant="label" color={colors.successText} weight="700" style={{ flex: 1 }}>
            {t('duty.gpsActive')} · {jeepney.plateNo}
          </AppText>
          <Badge label={t(statusKey(driver.status))} tone="green" />
        </View>
      ) : (
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: spacing.sm,
            paddingHorizontal: spacing.lg,
            paddingVertical: spacing.sm,
            backgroundColor: colors.surfaceMuted,
          }}
        >
          <Ionicons name="power-outline" size={18} color={colors.textMuted} />
          <AppText variant="label" color={colors.textMuted} weight="700" style={{ flex: 1 }}>
            {t('duty.gpsInactive')}
          </AppText>
        </View>
      )}
      <ScreenHeader
        title={t('duty.title')}
        subtitle={t('duty.subtitle')}
        right={
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('duty.sos')}
            onPress={() => void sendSos()}
            style={{
              width: 44,
              height: 44,
              borderRadius: 22,
              backgroundColor: colors.dangerSoft,
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <Ionicons name="warning" size={22} color={colors.danger} />
          </Pressable>
        }
      />
      <ScrollScreen
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />
        }
      >
        {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
        {notice ? (
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: spacing.sm,
              backgroundColor: colors.successSoft,
              borderRadius: radii.md,
              padding: spacing.md,
            }}
          >
            <Ionicons name="checkmark-circle" size={18} color={colors.success} />
            <AppText variant="caption" color={colors.success} style={{ flex: 1 }}>
              {notice}
            </AppText>
          </View>
        ) : null}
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

        <Card style={{ gap: spacing.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <View
              style={{
                width: 46,
                height: 46,
                borderRadius: 14,
                backgroundColor: colors.primarySoft,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="bus" size={24} color={colors.primary} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="body" weight="700">
                {jeepney.plateNo}
              </AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {t('duty.vehicle')} · {jeepney.bodyNo ?? '—'}
              </AppText>
            </View>
            <Badge
              label={t(statusKey(driver.status))}
              tone={statusTone(driver.status)}
            />
          </View>
          <DetailRow icon="git-branch-outline" label={t('duty.route')} value={jeepney.route?.name ?? '—'} />
          {activeTrip ? (
            <View
              style={{
                backgroundColor: colors.surfaceAlt,
                borderRadius: radii.md,
                padding: spacing.md,
                gap: 4,
              }}
            >
              <AppText variant="label" color={colors.textMuted}>
                {t('duty.tripActive')}
              </AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {t('duty.tripStarted', { time: relativeTime(activeTrip.startedAt) })}
              </AppText>
            </View>
          ) : null}
        </Card>

        <Card style={{ gap: spacing.md }}>
          <View style={{ gap: 4 }}>
            <AppText variant="heading">{t('duty.statusTitle')}</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {t('duty.statusBody')}
            </AppText>
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
            {(['on_route', 'full', 'on_break'] as const).map((status) => {
              const selected = driver.status === status;
              return (
                <Pressable
                  key={status}
                  onPress={() => {
                    if (isOnDuty) {
                      void changeDuty(status);
                    } else {
                      void changeDuty(status);
                    }
                  }}
                  disabled={busy}
                  style={{
                    flex: 1,
                    minWidth: 96,
                    paddingVertical: 12,
                    borderRadius: radii.md,
                    backgroundColor: selected ? colors.primary : colors.surface,
                    borderWidth: 1,
                    borderColor: selected ? colors.primary : colors.border,
                    alignItems: 'center',
                    opacity: busy ? 0.6 : 1,
                  }}
                >
                  <AppText
                    variant="caption"
                    weight="700"
                    color={selected ? colors.primaryText : colors.text}
                  >
                    {t(statusKey(status))}
                  </AppText>
                </Pressable>
              );
            })}
          </View>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            {isOnDuty ? (
              <Button
                label={t('common.offline')}
                onPress={() => void changeDuty('offline')}
                variant="danger"
                icon="power-outline"
                loading={busy}
                style={{ flex: 1 }}
              />
            ) : (
              <Button
                label={t('common.onDuty')}
                onPress={() => void changeDuty('on_route')}
                variant="success"
                icon="radio"
                loading={busy}
                style={{ flex: 1 }}
              />
            )}
          </View>
        </Card>

        <Card style={{ gap: spacing.md }}>
          <View style={{ gap: 4 }}>
            <AppText variant="heading">{t('duty.seatsTitle')}</AppText>
            <AppText variant="caption" color={colors.textMuted}>
              {t('duty.seatsBody')}
            </AppText>
          </View>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <Stepper value={seats} onChange={setSeats} min={0} max={jeepney.capacity} />
            <Button
              label={t('common.save')}
              onPress={() => void updateSeats()}
              size="sm"
              variant="secondary"
              loading={busy}
              disabled={!isOnDuty}
            />
          </View>
        </Card>

        <Card style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View style={{ gap: 2 }}>
              <AppText variant="heading">{t('duty.gpsTitle')}</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {trackingMode === 'off' ? t('duty.gpsInactive') : t('duty.gpsActive')}
              </AppText>
            </View>
            <Badge
              label={trackingMode === 'off' ? t('duty.gpsInactive') : t('duty.gpsActive')}
              tone={trackingMode === 'off' ? 'slate' : 'green'}
              icon={trackingMode === 'off' ? 'cloud-offline-outline' : 'radio'}
            />
          </View>
          {queueCount > 0 ? (
            <AppText variant="caption" color={colors.warning}>
              {t('duty.gpsQueued', { count: queueCount })}
            </AppText>
          ) : null}
          {lastFix ? (
            <AppText variant="caption" color={colors.textMuted}>
              {t('duty.gpsLastFix', { time: relativeTime(lastFix) })}
            </AppText>
          ) : null}
          <View style={{ flexDirection: 'row', gap: spacing.sm, flexWrap: 'wrap' }}>
            <Button
              label={foregroundGranted && !backgroundGranted ? t('duty.retryGps') : t('duty.gpsStart')}
              onPress={() => {
                if (foregroundGranted && !backgroundGranted) {
                  void requestPermissions();
                } else if (isOnDuty) {
                  void startTracking()
                    .then(async (result) => {
                      setTrackingMode(result.mode);
                      await flushQueue();
                      await refreshQueue();
                    })
                    .catch(() => setError(t('duty.gpsPermission')));
                } else {
                  void requestPermissions();
                }
              }}
              variant="secondary"
              icon="navigate"
              size="sm"
              style={{ flex: 1 }}
            />
            <Button
              label={t('duty.gpsStop')}
              onPress={() => {
                void stopTracking().then(() => {
                  setTrackingMode('off');
                  void refreshQueue();
                });
              }}
              variant="ghost"
              icon="stop"
              size="sm"
              style={{ flex: 1 }}
            />
            <Button
              label={t('duty.syncNow')}
              onPress={() => void syncQueue()}
              variant="secondary"
              icon="cloud-upload-outline"
              size="sm"
              style={{ flex: 1 }}
            />
          </View>
          {!backgroundGranted ? (
            <AppText variant="tiny" color={colors.textFaint}>
              {t('duty.gpsForeground')}
            </AppText>
          ) : null}
          <AppText variant="tiny" color={colors.textFaint}>
            {t('duty.offlineQueueHint')}
          </AppText>
          <AppText variant="tiny" color={colors.textFaint}>
            {t('duty.backgroundNote')}
          </AppText>
        </Card>

        <SectionHeader title={t('chats.title')} icon="chatbubbles-outline" />
        <Card style={{ padding: spacing.md }}>
          <Button
            label={t('chats.title')}
            onPress={() => navigation.navigate('DriverTabs', { screen: 'Chats' })}
            variant="secondary"
            icon="chatbubbles-outline"
            full
          />
        </Card>
      </ScrollScreen>
    </Screen>
  );
}


