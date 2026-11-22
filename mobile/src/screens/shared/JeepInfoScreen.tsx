import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import type { RootStackParamList } from '../../navigation/types';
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

export function JeepInfoScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const params = useRoute<RouteProp<RootStackParamList, 'JeepInfo'>>().params;
  const { t } = useI18n();
  const { colors } = useTheme();

  const [info, setInfo] = useState<{
    id: string;
    plateNo: string;
    bodyNo: string | null;
    capacity: number;
    route: { code: string; name: string; color: string } | null;
    driverFirstName: string | null;
    driverStatus: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await api.jeepneys.publicInfo(params.jeepneyId);
      setInfo(result);
      setError(null);
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setLoading(false);
    }
  }, [params.jeepneyId, t]);

  useEffect(() => {
    void load();
  }, [load]);

  if (loading) {
    return (
      <Screen>
        <ScreenHeader title={t('jeepInfo.title')} onBack={() => navigation.goBack()} />
        <Spinner label={t('common.loading')} />
      </Screen>
    );
  }

  if (!info) {
    return (
      <Screen>
        <ScreenHeader title={t('jeepInfo.title')} onBack={() => navigation.goBack()} />
        <ScrollScreen>
          {error ? <ErrorBanner message={error} onRetry={() => void load()} /> : null}
          <EmptyState icon="bus-outline" title={t('jeepInfo.notFound')} />
        </ScrollScreen>
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader title={info.plateNo} subtitle={info.route?.name} onBack={() => navigation.goBack()} />
      <ScrollScreen>
        <Card style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md }}>
            <View style={{ width: 56, height: 56, borderRadius: 16, backgroundColor: colors.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Ionicons name="bus" size={28} color={colors.primary} />
            </View>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="title">{info.plateNo}</AppText>
              {info.bodyNo ? <AppText variant="caption" color={colors.textMuted}>{info.bodyNo}</AppText> : null}
            </View>
          </View>
          <AppText variant="caption" color={colors.textMuted}>
            {t('jeepInfo.capacity')}: {info.capacity}
          </AppText>
          {info.route ? (
            <AppText variant="caption" color={colors.textMuted}>
              {t('jeepInfo.route')}: {info.route.code} · {info.route.name}
            </AppText>
          ) : null}
          {info.driverFirstName ? (
            <AppText variant="caption" color={colors.textMuted}>
              {t('jeepInfo.driver')}: {info.driverFirstName}
            </AppText>
          ) : null}
        </Card>

        <View style={{ flexDirection: 'row', gap: spacing.sm }}>
          <Button
            label={t('share.title')}
            onPress={() => navigation.navigate('ShareTrip', { jeepneyId: info.id })}
            icon="link-outline"
            style={{ flex: 1 }}
          />
          <Button
            label={t('jeepInfo.report')}
            onPress={() => navigation.navigate('Report', { jeepneyId: info.id })}
            variant="secondary"
            icon="flag-outline"
            style={{ flex: 1 }}
          />
        </View>
      </ScrollScreen>
    </Screen>
  );
}
