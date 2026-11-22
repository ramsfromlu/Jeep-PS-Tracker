import { useEffect, useState } from 'react';
import { ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { api } from '../../lib/api';
import { errorKey } from '../../lib/errors';
import type { TranslationKey } from '../../i18n/translations';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/theme';
import {
  AppText,
  Button,
  Card,
  ErrorBanner,
  Screen,
  ScrollScreen,
  SectionHeader,
  Segmented,
  Spinner,
} from '../../components/ui';
import { ScreenHeader } from '../../components/Header';
import type { RootStackParamList } from '../../navigation/types';

const TIMES = ['06:00', '07:00', '08:00', '12:00', '16:00', '17:00', '18:00'];

const DAYS: { value: number; key: TranslationKey }[] = [
  { value: 1, key: 'reminders.mon' },
  { value: 2, key: 'reminders.tue' },
  { value: 3, key: 'reminders.wed' },
  { value: 4, key: 'reminders.thu' },
  { value: 5, key: 'reminders.fri' },
  { value: 6, key: 'reminders.sat' },
  { value: 7, key: 'reminders.sun' },
];

export function RemindersScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { t } = useI18n();
  const { colors } = useTheme();

  const [enabled, setEnabled] = useState(false);
  const [timeLocal, setTimeLocal] = useState('07:00');
  const [days, setDays] = useState<number[]>([1, 2, 3, 4, 5]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    void api.reminders
      .get()
      .then((preference) => {
        if (!active) return;
        setEnabled(preference.enabled);
        setTimeLocal(preference.timeLocal);
        setDays(preference.daysOfWeek);
      })
      .catch((caught) => {
        if (active) setError(t(errorKey(caught)));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [t]);

  function toggleDay(day: number): void {
    setDays((current) =>
      current.includes(day) ? current.filter((value) => value !== day) : [...current, day].sort(),
    );
  }

  async function save(): Promise<void> {
    if (days.length === 0) {
      setError(t('reminders.pickDay'));
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await api.reminders.update({ enabled, timeLocal, daysOfWeek: days });
      setNotice(t('reminders.saved'));
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setSaving(false);
    }
  }

  if (loading) {
    return (
      <Screen>
        <ScreenHeader title={t('reminders.title')} onBack={() => navigation.goBack()} />
        <Spinner label={t('common.loading')} />
      </Screen>
    );
  }

  return (
    <Screen>
      <ScreenHeader
        title={t('reminders.title')}
        subtitle={t('reminders.subtitle')}
        onBack={() => navigation.goBack()}
      />
      <ScrollScreen>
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
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Ionicons name="notifications-outline" size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <AppText variant="heading">{t('reminders.enable')}</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {t('reminders.hint')}
              </AppText>
            </View>
          </View>
          <Segmented<'off' | 'on'>
            value={enabled ? 'on' : 'off'}
            onChange={(value) => setEnabled(value === 'on')}
            options={[
              { value: 'off', label: t('dataSaver.off') },
              { value: 'on', label: t('dataSaver.on') },
            ]}
          />
        </Card>

        <SectionHeader title={t('reminders.time')} icon="time-outline" />
        <Card>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
            {TIMES.map((time) => {
              const selected = time === timeLocal;
              return (
                <AppText
                  key={time}
                  onPress={() => setTimeLocal(time)}
                  variant="caption"
                  weight="700"
                  color={selected ? colors.primaryText : colors.textMuted}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 9,
                    borderRadius: radii.pill,
                    backgroundColor: selected ? colors.primary : colors.surfaceAlt,
                    borderWidth: 1,
                    borderColor: selected ? colors.primary : colors.border,
                    overflow: 'hidden',
                  }}
                >
                  {time}
                </AppText>
              );
            })}
          </ScrollView>
        </Card>

        <SectionHeader title={t('reminders.days')} icon="calendar-outline" />
        <Card>
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 8 }}>
            {DAYS.map((day) => {
              const selected = days.includes(day.value);
              return (
                <AppText
                  key={day.value}
                  onPress={() => toggleDay(day.value)}
                  variant="caption"
                  weight="700"
                  color={selected ? colors.primaryText : colors.textMuted}
                  style={{
                    paddingHorizontal: 14,
                    paddingVertical: 9,
                    borderRadius: radii.pill,
                    backgroundColor: selected ? colors.primary : colors.surfaceAlt,
                    borderWidth: 1,
                    borderColor: selected ? colors.primary : colors.border,
                    overflow: 'hidden',
                  }}
                >
                  {t(day.key)}
                </AppText>
              );
            })}
          </View>
        </Card>

        <Button
          label={t('common.save')}
          onPress={() => void save()}
          loading={saving}
          icon="save-outline"
          full
        />
      </ScrollScreen>
    </Screen>
  );
}
