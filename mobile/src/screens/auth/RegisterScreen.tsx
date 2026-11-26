import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';
import { spacing } from '../../theme/theme';
import { errorDetail, errorKey } from '../../lib/errors';
import {
  AppText,
  Button,
  Card,
  ErrorBanner,
  Input,
  Screen,
  Segmented,
} from '../../components/ui';
import { ScreenHeader } from '../../components/Header';
import { Logo } from '../../components/Logo';
import type { RootStackParamList } from '../../navigation/types';

type RoleChoice = 'student' | 'driver';

export function RegisterScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { register } = useAuth();
  const { t } = useI18n();
  const { colors } = useTheme();

  const [role, setRole] = useState<RoleChoice>('student');
  const [displayName, setDisplayName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [licenseNo, setLicenseNo] = useState('');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(): Promise<void> {
    if (busy) return;
    setError(null);
    if (displayName.trim().length < 2 || !email.trim()) {
      setError(t('errors.validation'));
      return;
    }
    if (password.length < 8) {
      setError(t('auth.register.passwordHint'));
      return;
    }
    if (password !== confirm) {
      setError(t('auth.register.passwordMismatch'));
      return;
    }
    if (role === 'driver' && licenseNo.trim().length < 4) {
      setError(t('auth.register.licenseHint'));
      return;
    }

    setBusy(true);
    try {
      await register({
        email: email.trim().toLowerCase(),
        password,
        displayName: displayName.trim(),
        ...(phone.trim() ? { phone: phone.trim() } : {}),
        role,
        ...(role === 'driver' ? { licenseNo: licenseNo.trim() } : {}),
      });
    } catch (caught) {
      const detail = errorDetail(caught);
      setError(detail ? `${t(errorKey(caught))} ${detail}` : t(errorKey(caught)));
    } finally {
      setBusy(false);
    }
  }

  return (
    <Screen>
      <ScreenHeader title={t('auth.register.title')} onBack={() => navigation.goBack()} />
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: spacing.lg, paddingBottom: 48, gap: spacing.lg }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.sm }}>
            <Logo variant="icon" tone="auto" size={40} />
            <View style={{ gap: 4, flex: 1 }}>
              <AppText variant="title">{t('auth.register.title')}</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {t('auth.register.subtitle')}
              </AppText>
            </View>
          </View>

          <Segmented<RoleChoice>
            value={role}
            onChange={setRole}
            options={[
              { value: 'student', label: t('auth.register.roleStudent'), icon: 'school-outline' },
              { value: 'driver', label: t('auth.register.roleDriver'), icon: 'bus-outline' },
            ]}
          />

          <Card style={{ gap: spacing.md }}>
            {error ? <ErrorBanner message={error} /> : null}

            <Input
              label={t('common.displayName')}
              value={displayName}
              onChangeText={setDisplayName}
              placeholder="Juan Dela Cruz"
              leftIcon="person-outline"
              autoCapitalize="words"
              editable={!busy}
            />
            <Input
              label={t('common.email')}
              value={email}
              onChangeText={setEmail}
              placeholder={t('auth.emailPlaceholder')}
              leftIcon="mail-outline"
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              editable={!busy}
            />
            <Input
              label={`${t('common.phone')} (${t('common.optional')})`}
              value={phone}
              onChangeText={setPhone}
              placeholder="0917 000 0000"
              leftIcon="call-outline"
              keyboardType="phone-pad"
              editable={!busy}
            />
            {role === 'driver' ? (
              <Input
                label={t('auth.register.licenseNo')}
                value={licenseNo}
                onChangeText={setLicenseNo}
                placeholder="N01-23-456789"
                leftIcon="card-outline"
                autoCapitalize="characters"
                editable={!busy}
                hint={t('auth.register.licenseHint')}
              />
            ) : null}
            <Input
              label={t('common.password')}
              value={password}
              onChangeText={setPassword}
              placeholder={t('auth.passwordPlaceholder')}
              secureTextEntry
              leftIcon="lock-closed-outline"
              editable={!busy}
            />
            <Input
              label={t('common.password')}
              value={confirm}
              onChangeText={setConfirm}
              placeholder={t('auth.passwordPlaceholder')}
              secureTextEntry
              leftIcon="lock-closed-outline"
              editable={!busy}
              onSubmitEditing={() => void submit()}
              returnKeyType="go"
            />

            <Button
              label={t('auth.register.submit')}
              onPress={() => void submit()}
              loading={busy}
              full
              size="lg"
              icon="person-add-outline"
            />
          </Card>

          {role === 'driver' ? (
            <View
              style={{
                flexDirection: 'row',
                gap: spacing.sm,
                backgroundColor: colors.warningSoft,
                borderRadius: 14,
                padding: spacing.md,
              }}
            >
              <Ionicons name="shield-checkmark-outline" size={18} color={colors.warning} />
              <AppText variant="caption" color={colors.warning} style={{ flex: 1, lineHeight: 18 }}>
                {t('auth.register.driverNote')}
              </AppText>
            </View>
          ) : null}

          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 6 }}>
            <AppText variant="caption" color={colors.textMuted}>
              {t('auth.register.haveAccount')}
            </AppText>
            <Pressable onPress={() => navigation.goBack()}>
              <AppText variant="caption" weight="700" color={colors.primary}>
                {t('auth.register.signIn')}
              </AppText>
            </Pressable>
          </View>

          <AppText variant="tiny" color={colors.textFaint} style={{ textAlign: 'center' }}>
            {t('auth.signUpNote')}
          </AppText>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}


