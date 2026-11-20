import { useCallback, useEffect, useState } from 'react';
import { RefreshControl, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation, useRoute, type RouteProp } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import { categoryKey, formatDateTime, statusKey, statusTone } from '../../lib/format';
import type { Report } from '../../types/api';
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
  OptionList,
  Screen,
  ScrollScreen,
  SectionHeader,
  Spinner,
} from '../../components/ui';
import { ScreenHeader } from '../../components/Header';
import type { RootStackParamList } from '../../navigation/types';

type Category = 'driver_behavior' | 'overcharging' | 'no_show' | 'app_issue' | 'other';

const CATEGORIES: { value: Category; key: TranslationKey }[] = [
  { value: 'driver_behavior', key: 'report.category.driverBehavior' },
  { value: 'overcharging', key: 'report.category.overcharging' },
  { value: 'no_show', key: 'report.category.noShow' },
  { value: 'app_issue', key: 'report.category.appIssue' },
  { value: 'other', key: 'report.category.other' },
];

export function ReportScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const params = useRoute<RouteProp<RootStackParamList, 'Report'>>().params;
  const { t } = useI18n();
  const { colors } = useTheme();

  const [category, setCategory] = useState<Category | null>(null);
  const [description, setDescription] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [reports, setReports] = useState<Report[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(async () => {
    try {
      setReports(await api.reports.mine());
      setError(null);
    } catch {
      setError(t('report.loadError'));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void load();
  }, [load]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 4000);
    return () => clearTimeout(timer);
  }, [notice]);

  async function submit(): Promise<void> {
    if (!category) {
      setError(t('report.required'));
      return;
    }
    if (description.trim().length < 10) {
      setError(t('report.tooShort'));
      return;
    }
    setSubmitting(true);
    setError(null);
    try {
      await api.reports.create({
        category,
        description: description.trim(),
        ...(params?.driverId ? { driverId: params.driverId } : {}),
        ...(params?.jeepneyId ? { jeepneyId: params.jeepneyId } : {}),
      });
      setDescription('');
      setCategory(null);
      setNotice(t('report.success'));
      await load();
    } catch (caught) {
      setError(`${t('report.submitError')} ${t(errorKey(caught))}`);
    } finally {
      setSubmitting(false);
    }
  }

  async function refresh(): Promise<void> {
    setRefreshing(true);
    await load();
    setRefreshing(false);
  }

  return (
    <Screen>
      <ScreenHeader
        title={t('report.title')}
        subtitle={t('report.subtitle')}
        onBack={() => navigation.goBack()}
      />
      {loading ? (
        <Spinner label={t('common.loading')} />
      ) : (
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

          {params?.driverName || params?.plateNo ? (
            <Card style={{ backgroundColor: colors.surfaceAlt, padding: spacing.md }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
                <Ionicons name="bus-outline" size={18} color={colors.textMuted} />
                <AppText variant="caption" color={colors.textMuted}>
                  {params.driverName ?? t('report.driver')}
                  {params.plateNo ? ` · ${params.plateNo}` : ''}
                </AppText>
              </View>
            </Card>
          ) : null}

          <Card style={{ gap: spacing.md }}>
            <AppText variant="label" color={colors.textMuted}>
              {t('report.category')}
            </AppText>
            <OptionList
              options={CATEGORIES.map((item) => ({ value: item.value, label: t(item.key) }))}
              value={category}
              onChange={(value) => setCategory(value as Category)}
            />
            <Input
              label={t('report.description')}
              value={description}
              onChangeText={setDescription}
              placeholder={t('report.descriptionPlaceholder')}
              multiline
              numberOfLines={5}
              maxLength={2000}
              style={{ minHeight: 110, textAlignVertical: 'top' }}
            />
            <Button
              label={t('report.submit')}
              onPress={() => void submit()}
              loading={submitting}
              full
              icon="flag-outline"
            />
          </Card>

          <SectionHeader title={t('report.mine')} icon="document-text-outline" />
          {reports.length === 0 ? (
            <EmptyState icon="document-outline" title={t('report.mineEmpty')} />
          ) : (
            reports.map((report) => (
              <Card key={report.id} style={{ padding: spacing.md }}>
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                  <Badge label={t(categoryKey(report.category))} tone="slate" />
                  <Badge label={t(statusKey(report.status))} tone={statusTone(report.status)} />
                  <View style={{ flex: 1 }} />
                  <AppText variant="tiny" color={colors.textFaint}>
                    {formatDateTime(report.createdAt)}
                  </AppText>
                </View>
                <AppText variant="caption" color={colors.textMuted}>
                  {report.description}
                </AppText>
                {report.adminNote ? (
                  <View
                    style={{
                      backgroundColor: colors.infoSoft,
                      borderRadius: radii.sm,
                      padding: spacing.sm,
                    }}
                  >
                    <AppText variant="tiny" color={colors.info}>
                      {t('report.adminNote')}: {report.adminNote}
                    </AppText>
                  </View>
                ) : null}
              </Card>
            ))
          )}
        </ScrollScreen>
      )}
    </Screen>
  );
}


