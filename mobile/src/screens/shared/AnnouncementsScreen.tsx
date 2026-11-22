import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import { formatDateTime } from '../../lib/format';
import type { Announcement } from '../../types/api';
import type { Tone } from '../../components/ui';
import type { TranslationKey } from '../../i18n/translations';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/theme';
import {
  AppText,
  Badge,
  Card,
  EmptyState,
  ErrorBanner,
  Screen,
  ScrollScreen,
  Segmented,
  Spinner,
} from '../../components/ui';
import { ScreenHeader } from '../../components/Header';
import type { RootStackParamList } from '../../navigation/types';

const SEVERITY_KEYS: Record<Announcement['severity'], TranslationKey> = {
  info: 'announcements.info',
  warning: 'announcements.warning',
  urgent: 'announcements.urgent',
};

const SEVERITY_TONES: Record<Announcement['severity'], Tone> = {
  info: 'blue',
  warning: 'amber',
  urgent: 'red',
};

export function AnnouncementsScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t } = useI18n();
  const { colors } = useTheme();

  const [items, setItems] = useState<Announcement[]>([]);
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await api.announcements.list());
      setError(null);
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  async function open(item: Announcement): Promise<void> {
    if (item.isRead) return;
    try {
      await api.announcements.markRead(item.id);
      setItems((current) =>
        current.map((entry) => (entry.id === item.id ? { ...entry, isRead: true } : entry)),
      );
    } catch (caught) {
      setError(t(errorKey(caught)));
    }
  }

  const visible = filter === 'unread' ? items.filter((item) => !item.isRead) : items;
  const unreadCount = items.filter((item) => !item.isRead).length;

  if (loading) {
    return (
      <Screen>
        <ScreenHeader title={t('announcements.title')} onBack={() => navigation.goBack()} />
        <Spinner label={t('common.loading')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        title={t('announcements.title')}
        subtitle={
          unreadCount > 0 ? t('announcements.unread', { count: unreadCount }) : undefined
        }
        onBack={() => navigation.goBack()}
      />
      <ScrollScreen
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void load()} tintColor={colors.primary} />
        }
      >
        {error ? <ErrorBanner message={error} /> : null}

        <Segmented<'all' | 'unread'>
          value={filter}
          onChange={setFilter}
          options={[
            { value: 'all', label: t('common.all') },
            { value: 'unread', label: t('announcements.unreadShort') },
          ]}
        />

        {visible.length === 0 ? (
          <EmptyState
            icon="megaphone-outline"
            title={t('announcements.empty')}
            body={t('announcements.emptyBody')}
          />
        ) : (
          visible.map((item) => (
            <Card key={item.id} style={{ gap: spacing.sm }}>
              <View style={{ flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 6 }}>
                <Badge
                  label={t(SEVERITY_KEYS[item.severity])}
                  tone={SEVERITY_TONES[item.severity]}
                />
                <Badge label={item.routeName ?? t('announcements.allRoutes')} tone="teal" />
                {!item.isRead ? (
                  <View
                    style={{
                      width: 8,
                      height: 8,
                      borderRadius: 4,
                      backgroundColor: colors.primary,
                    }}
                  />
                ) : null}
                <View style={{ flex: 1 }} />
                <AppText variant="tiny" color={colors.textFaint}>
                  {formatDateTime(item.createdAt)}
                </AppText>
              </View>
              <AppText variant="heading">{item.title}</AppText>
              <AppText variant="caption">{item.message}</AppText>
              {!item.isRead ? (
                <AppText
                  variant="tiny"
                  weight="700"
                  color={colors.primary}
                  onPress={() => void open(item)}
                  style={{ borderRadius: radii.sm, overflow: 'hidden' }}
                >
                  <Ionicons name="checkmark-done-outline" size={13} color={colors.primary} />{' '}
                  {t('announcements.markRead')}
                </AppText>
              ) : (
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}>
                  <Ionicons name="checkmark-circle" size={13} color={colors.success} />
                  <AppText variant="tiny" color={colors.textFaint}>
                    {t('announcements.read')}
                  </AppText>
                </View>
              )}
            </Card>
          ))
        )}
      </ScrollScreen>
    </Screen>
  );
}
