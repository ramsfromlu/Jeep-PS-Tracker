import { useCallback, useState } from 'react';
import { Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import { relativeTime } from '../../lib/format';
import { openNotificationData } from '../../lib/notification-nav';
import type { AppNotification } from '../../types/api';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/theme';
import {
  AppText,
  Button,
  EmptyState,
  ErrorBanner,
  Screen,
  ScrollScreen,
  Spinner,
} from '../../components/ui';
import { ScreenHeader } from '../../components/Header';
import { useSocketEvent } from '../../hooks/useSocketEvent';
import type { RootStackParamList } from '../../navigation/types';

function iconFor(type: string): { name: keyof typeof Ionicons.glyphMap; tone: 'teal' | 'red' | 'green' | 'amber' } {
  switch (type) {
    case 'chat':
      return { name: 'chatbubble-ellipses', tone: 'teal' };
    case 'near_stop':
      return { name: 'location', tone: 'amber' };
    case 'sos':
    case 'sos_ack':
    case 'sos_resolved':
      return { name: 'warning', tone: 'red' };
    case 'driver_approved':
      return { name: 'shield-checkmark', tone: 'green' };
    default:
      return { name: 'notifications', tone: 'teal' };
  }
}

export function NotificationsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t } = useI18n();
  const { colors } = useTheme();

  const [items, setItems] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [marking, setMarking] = useState(false);

  const load = useCallback(async () => {
    try {
      const result = await api.notifications.list();
      setItems(result.items);
      setError(null);
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  useSocketEvent(
    'notification',
    useCallback((payload) => {
      const incoming: AppNotification = {
        id: `live-${Date.now()}`,
        type: payload.type,
        title: payload.title,
        body: payload.body,
        data: payload.data ?? null,
        readAt: null,
        isRead: false,
        createdAt: new Date().toISOString(),
      };
      setItems((current) => [incoming, ...current]);
    }, []),
  );

  async function refresh(): Promise<void> {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  async function markAll(): Promise<void> {
    setMarking(true);
    try {
      await api.notifications.markAllRead();
      setItems((current) =>
        current.map((item) => ({ ...item, isRead: true, readAt: new Date().toISOString() })),
      );
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setMarking(false);
    }
  }

  const unread = items.filter((item) => !item.isRead).length;

  return (
    <Screen>
      <ScreenHeader
        title={t('notifications.title')}
        onBack={() => navigation.goBack()}
        right={
          unread > 0 ? (
            <Button
              label={t('notifications.markAll')}
              size="sm"
              variant="ghost"
              onPress={() => void markAll()}
              loading={marking}
            />
          ) : undefined
        }
      />
      {loading ? (
        <Spinner label={t('common.loading')} />
      ) : (
        <ScrollScreen
          refreshControl={
            <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />
          }
        >
          {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}

          {items.length === 0 ? (
            <EmptyState
              icon="notifications-outline"
              title={t('notifications.empty')}
              body={t('notifications.emptyBody')}
            />
          ) : (
            items.map((item) => {
              const meta = iconFor(item.type);
              const toneColor =
                meta.tone === 'red'
                  ? colors.danger
                  : meta.tone === 'amber'
                    ? colors.warning
                    : meta.tone === 'green'
                      ? colors.success
                      : colors.primary;
              return (
                <Pressable
                  key={item.id}
                  onPress={() => {
                    if (!item.isRead) {
                      setItems((current) =>
                        current.map((entry) =>
                          entry.id === item.id ? { ...entry, isRead: true } : entry,
                        ),
                      );
                    }
                    if (!openNotificationData(item.data)) {
                      // No target: stay on the list.
                    }
                  }}
                  style={{
                    flexDirection: 'row',
                    gap: spacing.sm,
                    padding: spacing.md,
                    borderRadius: radii.lg,
                    backgroundColor: item.isRead ? colors.surface : colors.surfaceAlt,
                    borderWidth: 1,
                    borderColor: item.isRead ? colors.border : colors.primarySoft,
                  }}
                >
                  <View
                    style={{
                      width: 38,
                      height: 38,
                      borderRadius: 12,
                      backgroundColor: colors.surfaceMuted,
                      alignItems: 'center',
                      justifyContent: 'center',
                    }}
                  >
                    <Ionicons name={meta.name} size={19} color={toneColor} />
                  </View>
                  <View style={{ flex: 1, gap: 3 }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <AppText variant="body" weight={item.isRead ? '600' : '800'} style={{ flex: 1 }} numberOfLines={1}>
                        {item.title}
                      </AppText>
                      {!item.isRead ? (
                        <View
                          style={{
                            width: 7,
                            height: 7,
                            borderRadius: 4,
                            backgroundColor: colors.primary,
                          }}
                        />
                      ) : null}
                    </View>
                    <AppText variant="caption" color={colors.textMuted} numberOfLines={3}>
                      {item.body}
                    </AppText>
                    <AppText variant="tiny" color={colors.textFaint}>
                      {relativeTime(item.createdAt)}
                    </AppText>
                  </View>
                </Pressable>
              );
            })
          )}
        </ScrollScreen>
      )}
    </Screen>
  );
}


