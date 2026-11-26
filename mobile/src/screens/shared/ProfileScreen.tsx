import { useState } from 'react';
import { Alert, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { errorKey } from '../../lib/errors';
import { useDataSaver, setDataSaver } from '../../lib/preferences';
import { registerPushToken, unregisterPushToken } from '../../lib/push';
import { useAuth } from '../../context/AuthContext';
import { useI18n, type Language } from '../../i18n';
import { useTheme, type ThemeMode } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/theme';
import type { RootStackParamList } from '../../navigation/types';
import {
  AppText,
  Avatar,
  Badge,
  Button,
  Card,
  DetailRow,
  ErrorBanner,
  Input,
  Screen,
  ScrollScreen,
  SectionHeader,
  Segmented,
  Spinner,
} from '../../components/ui';
import { ScreenHeader } from '../../components/Header';
import { Logo } from '../../components/Logo';
import Constants from 'expo-constants';

export function ProfileScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { user, driver, logout, updateProfile } = useAuth();
  const { t, language, setLanguage } = useI18n();
  const { colors, mode, setMode } = useTheme();
  const dataSaver = useDataSaver();

  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [phone, setPhone] = useState(user?.phone ?? '');
  const [saving, setSaving] = useState(false);
  const [pushStatus, setPushStatus] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  if (!user) {
    return (
      <Screen>
        <Spinner />
      </Screen>
    );
  }

  async function saveProfile(): Promise<void> {
    if (saving) return;
    setSaving(true);
    setError(null);
    try {
      await updateProfile({ displayName: displayName.trim(), phone: phone.trim() || null });
      setNotice(t('profile.saved'));
    } catch (caught) {
      setError(t(errorKey(caught)));
    } finally {
      setSaving(false);
    }
  }

  async function enablePush(): Promise<void> {
    setPushStatus(t('common.loading'));
    const status = await registerPushToken({ requestPermission: true });
    const label =
      status === 'registered'
        ? t('profile.pushRegistered')
        : status === 'denied'
          ? t('profile.pushDenied')
          : status === 'unsupported'
            ? t('profile.pushUnavailable')
            : t('profile.pushError');
    setPushStatus(label);
  }

  async function disablePush(): Promise<void> {
    await unregisterPushToken();
    setPushStatus(t('profile.pushRemoved'));
  }

  function confirmLogout(): void {
    Alert.alert(t('common.logout'), undefined, [
      { text: t('common.cancel'), style: 'cancel' },
      {
        text: t('common.logout'),
        style: 'destructive',
        onPress: () => {
          void logout();
        },
      },
    ]);
  }

  return (
    <Screen>
      <ScreenHeader title={t('profile.title')} subtitle={t('profile.subtitle')} />
      <ScrollScreen>
        <Card style={{ alignItems: 'center', gap: spacing.sm }}>
          <Logo variant="full" tone="auto" size={96} />
          <AppText variant="caption" color={colors.textMuted}>
            {t('common.tagline')}
          </AppText>
          <AppText variant="tiny" color={colors.textFaint}>
            {Constants.expoConfig?.version ?? '1.0.0'}
          </AppText>
        </Card>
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

        <Card style={{ alignItems: 'center', gap: spacing.sm }}>
          <Avatar name={user.displayName} size={72} />
          <AppText variant="title">{user.displayName}</AppText>
          <AppText variant="caption" color={colors.textMuted}>
            {user.email}
          </AppText>
          <Badge label={t(`role.${user.role}`)} tone="teal" />
          {driver && !driver.isApproved ? (
            <Badge label={t('duty.pendingTitle')} tone="amber" />
          ) : null}
        </Card>

        <SectionHeader title={t('profile.account')} icon="person-outline" />
        <Card style={{ gap: spacing.md }}>
          <Input
            label={t('common.displayName')}
            value={displayName}
            onChangeText={setDisplayName}
            leftIcon="person-outline"
          />
          <Input
            label={`${t('common.phone')} (${t('common.optional')})`}
            value={phone}
            onChangeText={setPhone}
            leftIcon="call-outline"
            keyboardType="phone-pad"
          />
          <Button label={t('common.save')} onPress={() => void saveProfile()} loading={saving} full />
        </Card>

        <SectionHeader title={t('profile.appearance')} icon="color-palette-outline" />
        <Card style={{ gap: spacing.md }}>
          <AppText variant="label" color={colors.textMuted}>
            {t('profile.theme')}
          </AppText>
          <Segmented<ThemeMode>
            value={mode}
            onChange={setMode}
            options={[
              { value: 'system', label: t('profile.themeSystem'), icon: 'phone-portrait-outline' },
              { value: 'light', label: t('profile.themeLight'), icon: 'sunny-outline' },
              { value: 'dark', label: t('profile.themeDark'), icon: 'moon-outline' },
            ]}
          />
          <AppText variant="label" color={colors.textMuted}>
            {t('profile.language')}
          </AppText>
          <Segmented<Language>
            value={language}
            onChange={setLanguage}
            options={[
              { value: 'en', label: 'English' },
              { value: 'fil', label: 'Filipino' },
            ]}
          />
        </Card>

        <SectionHeader title={t('profile.notifications')} icon="notifications-outline" />
        <Card style={{ gap: spacing.md }}>
          <AppText variant="caption" color={colors.textMuted}>
            {pushStatus ?? t('profile.pushHint')}
          </AppText>
          <View style={{ flexDirection: 'row', gap: spacing.sm }}>
            <Button
              label={t('profile.enablePush')}
              onPress={() => void enablePush()}
              variant="secondary"
              icon="notifications-outline"
              style={{ flex: 1 }}
            />
            <Button
              label={t('profile.disablePush')}
              onPress={() => void disablePush()}
              variant="ghost"
              icon="notifications-off-outline"
              style={{ flex: 1 }}
            />
          </View>
        </Card>

        <SectionHeader title={t('profile.preferences')} icon="options-outline" />
        <Card style={{ gap: spacing.md }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Ionicons name="cloud-offline-outline" size={22} color={colors.primary} />
            <View style={{ flex: 1 }}>
              <AppText variant="label">{t('dataSaver.title')}</AppText>
              <AppText variant="tiny" color={colors.textMuted}>
                {t('dataSaver.hint')}
              </AppText>
            </View>
          </View>
          <Segmented<'off' | 'on'>
            value={dataSaver ? 'on' : 'off'}
            onChange={(value) => void setDataSaver(value === 'on')}
            options={[
              { value: 'off', label: t('dataSaver.off') },
              { value: 'on', label: t('dataSaver.on') },
            ]}
          />
          {user.role === 'student' ? (
            <Button
              label={t('common.alerts')}
              variant="secondary"
              icon="notifications-outline"
              onPress={() => navigation.navigate('Alerts')}
              full
            />
          ) : null}
          <Button
            label={t('reminders.title')}
            variant="secondary"
            icon="notifications-outline"
            onPress={() => navigation.navigate('Reminders')}
            full
          />
          <Button
            label={t('announcements.title')}
            variant="secondary"
            icon="megaphone-outline"
            onPress={() => navigation.navigate('Announcements')}
            full
          />
          {user.role === 'student' ? (
            <Button
              label={t('lostFound.title')}
              variant="secondary"
              icon="briefcase-outline"
              onPress={() => navigation.navigate('LostFound')}
              full
            />
          ) : null}
        </Card>

        {user.role === 'driver' && driver ? (
          <>
            <SectionHeader title={t('duty.vehicle')} icon="bus-outline" />
            <Card style={{ gap: spacing.sm }}>
              <DetailRow icon="bus-outline" label={t('duty.vehicle')} value={driver.jeepney?.plateNo ?? '—'} />
              <DetailRow icon="git-branch-outline" label={t('duty.route')} value={driver.jeepney?.route?.name ?? '—'} />
              <DetailRow icon="shield-checkmark-outline" label={t('profile.approval')} value={driver.isApproved ? t('common.yes') : t('common.no')} />
            </Card>
          </>
        ) : null}

        <Button
          label={t('common.logout')}
          onPress={confirmLogout}
          variant="danger"
          icon="log-out-outline"
          full
        />
      </ScrollScreen>
    </Screen>
  );
}


