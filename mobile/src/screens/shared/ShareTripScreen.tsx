import { useCallback, useEffect, useState } from 'react';
import { View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/theme';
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
import type { RootStackParamList } from '../../navigation/types';

export function ShareTripScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const params = useRoute<RouteProp<RootStackParamList, 'ShareTrip'>>().params;
  const { t } = useI18n();
  const { colors } = useTheme();

  const [links, setLinks] = useState<Array<{ id: string; token: string; expiresAt: string; revokedAt: string | null }>>([]);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  const load = useCallback(async () => {
    try {
      const result = await api.share.list();
      setLinks(result.map((l) => ({ id: l.id, token: l.token, expiresAt: l.expiresAt, revokedAt: l.revokedAt })));
      setError(null);
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    void load();
  }, [load]);

  async function createLink(): Promise<void> {
    setCreating(true);
    setError(null);
    try {
      const result = await api.share.create({
        expiresInMinutes: 30,
        ...(params?.jeepneyId ? { jeepneyId: params.jeepneyId } : {}),
        ...(params?.routeId ? { routeId: params.routeId } : {}),
      });
      const url = `https://jeep-ps-tracker.app/share/${result.token}`;
      setNotice(`${t('share.created')} ${url}`);
      await load();
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setCreating(false);
    }
  }

  async function revoke(id: string): Promise<void> {
    try {
      await api.share.revoke(id);
      await load();
    } catch (caught) {
      setError(t(errorKey(caught)));
    }
  }

  if (loading) {
    return (
      <Screen>
        <ScreenHeader title={t('share.title')} onBack={() => navigation.goBack()} />
        <Spinner label={t('common.loading')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader title={t('share.title')} subtitle={t('share.subtitle')} onBack={() => navigation.goBack()} />
      <ScrollScreen>
        {error ? <ErrorBanner message={error} /> : null}
        {notice ? (
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm, backgroundColor: colors.successSoft, borderRadius: radii.md, padding: spacing.md }}>
            <Ionicons name="checkmark-circle" size={18} color={colors.success} />
            <AppText variant="caption" color={colors.success} style={{ flex: 1 }}>{notice}</AppText>
          </View>
        ) : null}

        <Card style={{ gap: spacing.md }}>
          <AppText variant="body" weight="700">{t('share.create')}</AppText>
          <AppText variant="caption" color={colors.textMuted}>{t('share.createBody')}</AppText>
          <Button label={t('share.generate')} onPress={() => void createLink()} loading={creating} full icon="link-outline" />
        </Card>

        <AppText variant="heading">{t('share.active')}</AppText>
        {links.filter((l) => !l.revokedAt && new Date(l.expiresAt) > new Date()).length === 0 ? (
          <EmptyState icon="link-outline" title={t('share.empty')} body={t('share.emptyBody')} />
        ) : (
          links
            .filter((l) => !l.revokedAt && new Date(l.expiresAt) > new Date())
            .map((link) => (
              <Card key={link.id} style={{ padding: spacing.md, gap: spacing.sm }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                  <Ionicons name="link" size={18} color={colors.primary} />
                  <View style={{ flex: 1 }}>
                    <AppText variant="caption" weight="600">jeep-ps-tracker.app/share/{link.token.slice(0, 8)}…</AppText>
                    <AppText variant="tiny" color={colors.textFaint}>
                      {t('share.expires')} {new Date(link.expiresAt).toLocaleString()}
                    </AppText>
                  </View>
                  <Button label={t('common.delete')} size="sm" variant="danger" onPress={() => void revoke(link.id)} />
                </View>
              </Card>
            ))
        )}
      </ScrollScreen>
    </Screen>
  );
}
