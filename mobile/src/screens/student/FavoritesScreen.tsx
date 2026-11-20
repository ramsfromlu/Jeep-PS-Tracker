import { useCallback, useState } from 'react';
import { Alert, Pressable, RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useFocusEffect, useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import type { FavoriteItem } from '../../types/api';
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
  Screen,
  ScrollScreen,
  SectionHeader,
  Spinner,
} from '../../components/ui';
import { RoutePill, ScreenHeader } from '../../components/Header';
import type { RootStackParamList } from '../../navigation/types';

export function FavoritesScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t } = useI18n();
  const { colors } = useTheme();

  const [items, setItems] = useState<FavoriteItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      setItems(await api.favorites.list());
      setError(null);
    } catch (caught) {
      setError(`${t('favorites.loadError')} ${t(errorKey(caught))}`);
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  async function refresh(): Promise<void> {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  function confirmRemove(favorite: FavoriteItem): void {
    Alert.alert(t('favorites.confirmRemove'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.remove'),
        style: 'destructive',
        onPress: () => {
          void api.favorites
            .remove(favorite.id)
            .then(setItems)
            .catch((caught) => setError(t(errorKey(caught))));
        },
      },
    ]);
  }

  const routes = items.filter((item) => item.route);
  const jeepneys = items.filter((item) => item.jeepney);

  return (
    <Screen>
      <ScreenHeader title={t('favorites.title')} subtitle={t('favorites.subtitle')} />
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
              icon="heart-outline"
              title={t('favorites.empty')}
              body={t('favorites.emptyBody')}
              actionLabel={t('common.openMap')}
              onAction={() => navigation.navigate('StudentTabs', { screen: 'Home' })}
            />
          ) : null}

          {routes.length > 0 ? (
            <>
              <SectionHeader title={t('favorites.routes')} icon="git-branch-outline" />
              {routes.map((item) =>
                item.route ? (
                  <Card key={item.id} style={{ padding: 0, overflow: 'hidden' }}>
                    <View style={{ flexDirection: 'row' }}>
                      <View style={{ width: 6, backgroundColor: item.route.color }} />
                      <View style={{ flex: 1, padding: spacing.md, gap: spacing.sm }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <RoutePill code={item.route.code} color={item.route.color} />
                          <AppText variant="body" weight="700" style={{ flex: 1 }} numberOfLines={1}>
                            {item.route.name}
                          </AppText>
                          <Pressable
                            onPress={() => confirmRemove(item)}
                            hitSlop={8}
                            accessibilityLabel={t('favorites.remove')}
                          >
                            <Ionicons name="close-circle" size={22} color={colors.textFaint} />
                          </Pressable>
                        </View>
                        <AppText variant="caption" color={colors.textMuted}>
                          {item.route.origin} → {item.route.destination}
                        </AppText>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                          {item.route.isActiveNow ? (
                            <Badge
                              label={t('favorites.activeNow', { count: item.route.activeJeepneys })}
                              tone="green"
                              icon="radio"
                            />
                          ) : (
                            <Badge label={t('favorites.noActive')} tone="slate" />
                          )}
                          <View style={{ flex: 1 }} />
                          <Button
                            label={t('favorites.openLive')}
                            size="sm"
                            variant="secondary"
                            icon="map-outline"
                            onPress={() =>
                              navigation.navigate('StudentTabs', {
                                screen: 'Home',
                                params: { routeId: item.route?.id },
                              })
                            }
                          />
                        </View>
                      </View>
                    </View>
                  </Card>
                ) : null,
              )}
            </>
          ) : null}

          {jeepneys.length > 0 ? (
            <>
              <SectionHeader title={t('favorites.jeepneys')} icon="bus-outline" />
              {jeepneys.map((item) =>
                item.jeepney ? (
                  <Card key={item.id} style={{ padding: spacing.md }}>
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                      <View
                        style={{
                          width: 42,
                          height: 42,
                          borderRadius: radii.md,
                          backgroundColor: colors.primarySoft,
                          alignItems: 'center',
                          justifyContent: 'center',
                        }}
                      >
                        <Ionicons name="bus" size={21} color={colors.primary} />
                      </View>
                      <View style={{ flex: 1, gap: 2 }}>
                        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                          <AppText variant="body" weight="700">
                            {item.jeepney.plateNo}
                          </AppText>
                          {item.jeepney.isOnDuty ? (
                            <Badge label={t('common.onDuty')} tone="green" />
                          ) : (
                            <Badge label={t('favorites.notOnDuty')} tone="slate" />
                          )}
                        </View>
                        {item.jeepney.bodyNo ? (
                          <AppText variant="caption" color={colors.textMuted}>
                            {item.jeepney.bodyNo}
                          </AppText>
                        ) : null}
                      </View>
                      <Pressable
                        onPress={() => confirmRemove(item)}
                        hitSlop={8}
                        accessibilityLabel={t('favorites.remove')}
                        style={{ padding: 6 }}
                      >
                        <Ionicons name="close-circle" size={22} color={colors.textFaint} />
                      </Pressable>
                      <Button
                        label={t('favorites.track')}
                        size="sm"
                        icon="navigate"
                        onPress={() =>
                          navigation.navigate('Track', {
                            jeepneyId: item.jeepney?.id ?? '',
                            routeId: item.jeepney?.routeId ?? undefined,
                          })
                        }
                      />
                    </View>
                  </Card>
                ) : null,
              )}
            </>
          ) : null}
        </ScrollScreen>
      )}
    </Screen>
  );
}


