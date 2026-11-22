import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import { formatDateTime } from '../../lib/format';
import type { LostFoundItem, Route } from '../../types/api';
import type { TranslationKey } from '../../i18n/translations';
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
  Screen,
  ScrollScreen,
  SectionHeader,
  Spinner,
} from '../../components/ui';
import { ScreenHeader } from '../../components/Header';
import type { RootStackParamList } from '../../navigation/types';

const STATUS_KEYS: Record<LostFoundItem['status'], TranslationKey> = {
  open: 'lostFound.statusOpen',
  claimed: 'lostFound.statusClaimed',
  closed: 'lostFound.statusClosed',
};

const STATUS_TONES: Record<LostFoundItem['status'], 'red' | 'green' | 'slate'> = {
  open: 'red',
  claimed: 'green',
  closed: 'slate',
};

export function LostFoundScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t } = useI18n();
  const { colors } = useTheme();

  const [routes, setRoutes] = useState<Route[]>([]);
  const [routeId, setRouteId] = useState<string | null>(null);
  const [description, setDescription] = useState('');
  const [items, setItems] = useState<LostFoundItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const [routeList, mine] = await Promise.all([api.routes.list(), api.lostFound.mine()]);
      setRoutes(routeList);
      setItems(mine);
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

  async function submit(): Promise<void> {
    if (description.trim().length < 10) {
      setError(t('lostFound.tooShort'));
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api.lostFound.create({
        description: description.trim(),
        ...(routeId ? { routeId } : {}),
      });
      setDescription('');
      setNotice(t('lostFound.success'));
      await load();
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setSubmitting(false);
    }
  }

  async function refresh(): Promise<void> {
    setRefreshing(true);
    await load();
  }

  if (loading) {
    return (
      <Screen>
        <ScreenHeader title={t('lostFound.title')} onBack={() => navigation.goBack()} />
        <Spinner label={t('common.loading')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        title={t('lostFound.title')}
        subtitle={t('lostFound.subtitle')}
        onBack={() => navigation.goBack()}
      />
      <ScrollScreen
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => void refresh()} tintColor={colors.primary} />
        }
      >
        {error ? <ErrorBanner message={error} /> : null}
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

        <Card style={{ gap: spacing.md }}>
          <Input
            label={t('lostFound.description')}
            value={description}
            onChangeText={setDescription}
            placeholder={t('lostFound.descPlaceholder')}
            multiline
            numberOfLines={4}
            maxLength={1000}
            style={{ minHeight: 90, textAlignVertical: 'top' }}
          />
          <View style={{ gap: 6 }}>
            <AppText variant="label" color={colors.textMuted}>
              {t('lostFound.routeOptional')}
            </AppText>
            <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
              <AppText
                onPress={() => setRouteId(null)}
                variant="caption"
                weight="600"
                color={routeId === null ? colors.primaryText : colors.textMuted}
                style={{
                  paddingHorizontal: 12,
                  paddingVertical: 7,
                  borderRadius: radii.pill,
                  backgroundColor: routeId === null ? colors.primary : colors.surface,
                  borderWidth: 1,
                  borderColor: routeId === null ? colors.primary : colors.border,
                  overflow: 'hidden',
                }}
              >
                {t('common.none')}
              </AppText>
              {routes.map((route) => {
                const selected = route.id === routeId;
                return (
                  <AppText
                    key={route.id}
                    onPress={() => setRouteId(route.id)}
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
                    {route.code}
                  </AppText>
                );
              })}
            </ScrollView>
          </View>
          <Button
            label={t('lostFound.submit')}
            onPress={() => void submit()}
            loading={submitting}
            icon="search-outline"
            full
          />
        </Card>

        <SectionHeader title={t('lostFound.mine')} icon="briefcase-outline" />
        {items.length === 0 ? (
          <EmptyState icon="briefcase-outline" title={t('lostFound.empty')} />
        ) : (
          items.map((item) => (
            <Card key={item.id} style={{ gap: spacing.sm }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                <Badge label={t(STATUS_KEYS[item.status])} tone={STATUS_TONES[item.status]} />
                {item.routeName ? <Badge label={item.routeName} tone="teal" /> : null}
                <View style={{ flex: 1 }} />
                <AppText variant="tiny" color={colors.textFaint}>
                  {formatDateTime(item.createdAt)}
                </AppText>
              </View>
              <AppText variant="caption">{item.description}</AppText>
              {item.response ? (
                <View style={{ backgroundColor: colors.infoSoft, borderRadius: radii.sm, padding: spacing.sm }}>
                  <AppText variant="tiny" color={colors.info}>
                    {t('lostFound.adminResponse')}: {item.response}
                  </AppText>
                </View>
              ) : null}
            </Card>
          ))
        )}
      </ScrollScreen>
    </Screen>
  );
}
