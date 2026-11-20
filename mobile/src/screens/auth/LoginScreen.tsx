import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useAuth } from '../../context/AuthContext';
import { useI18n } from '../../i18n';
import { useTheme } from '../../theme/ThemeProvider';
import { radii, spacing } from '../../theme/theme';
import { errorDetail, errorKey } from '../../lib/errors';
import { AppText, Button, Card, ErrorBanner, Input, Screen } from '../../components/ui';
import type { RootStackParamList } from '../../navigation/types';

export function LoginScreen() {
  const navigation = useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { login, logout } = useAuth();
  const { t } = useI18n();
  const { colors } = useTheme();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function submit(): Promise<void> {
    if (busy) return;
    setError(null);
    if (!email.trim() || !password) {
      setError(t('errors.validation'));
      return;
    }
    setBusy(true);
    try {
      const session = await login(email, password);
      if (session.user.role === 'admin') {
        await logout();
        setError(t('auth.login.adminBlocked'));
      }
    } catch (caught) {
      const detail = errorDetail(caught);
      setError(detail ? `${t(errorKey(caught))} ${detail}` : t(errorKey(caught)));
    } finally {
      setBusy(false);
    }
  }

  function useDemo(): void {
    setEmail('maria@student.ph');
    setPassword('Student123!');
  }

  return (
    <Screen>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <ScrollView
          contentContainerStyle={{ padding: spacing.xl, paddingBottom: 40, gap: spacing.lg }}
          keyboardShouldPersistTaps="handled"
        >
          <View style={{ paddingTop: spacing.xl, gap: spacing.md }}>
            <View
              style={{
                width: 62,
                height: 62,
                borderRadius: 20,
                backgroundColor: colors.primary,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Ionicons name="bus" size={34} color={colors.primaryText} />
            </View>
            <AppText variant="display">{t('common.appName')}</AppText>
            <AppText variant="body" color={colors.textMuted}>
              {t('common.tagline')}
            </AppText>
          </View>

          <Card style={{ gap: spacing.lg, marginTop: spacing.md }}>
            <View style={{ gap: 4 }}>
              <AppText variant="title">{t('auth.login.title')}</AppText>
              <AppText variant="caption" color={colors.textMuted}>
                {t('auth.login.subtitle')}
              </AppText>
            </View>

            {error ? <ErrorBanner message={error} /> : null}

            <Input
              label={t('common.email')}
              value={email}
              onChangeText={setEmail}
              placeholder={t('auth.emailPlaceholder')}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="email-address"
              textContentType="emailAddress"
              leftIcon="mail-outline"
              editable={!busy}
            />
            <View>
              <Input
                label={t('common.password')}
                value={password}
                onChangeText={setPassword}
                placeholder={t('auth.passwordPlaceholder')}
                secureTextEntry={!showPassword}
                autoCapitalize="none"
                textContentType="password"
                leftIcon="lock-closed-outline"
                editable={!busy}
                onSubmitEditing={() => void submit()}
                returnKeyType="go"
              />
              <Pressable
                onPress={() => setShowPassword((current) => !current)}
                hitSlop={8}
                style={{ position: 'absolute', right: 12, top: 34 }}
                accessibilityRole="button"
                accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
              >
                <Ionicons
                  name={showPassword ? 'eye-off-outline' : 'eye-outline'}
                  size={20}
                  color={colors.textMuted}
                />
              </Pressable>
            </View>

            <Button
              label={t('auth.login.submit')}
              onPress={() => void submit()}
              loading={busy}
              full
              size="lg"
              icon="log-in-outline"
            />
            <Pressable onPress={useDemo} style={{ alignItems: 'center' }}>
              <AppText variant="caption" color={colors.textFaint}>
                {t('auth.login.demo')}
              </AppText>
            </Pressable>
          </Card>

          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              justifyContent: 'center',
              gap: 6,
              flexWrap: 'wrap',
            }}
          >
            <AppText variant="caption" color={colors.textMuted}>
              {t('auth.login.noAccount')}
            </AppText>
            <Pressable onPress={() => navigation.navigate('Register')}>
              <AppText variant="caption" weight="700" color={colors.primary}>
                {t('auth.login.createAccount')}
              </AppText>
            </Pressable>
          </View>

          <View
            style={{
              flexDirection: 'row',
              gap: spacing.sm,
              backgroundColor: colors.surfaceAlt,
              borderRadius: radii.md,
              padding: spacing.md,
            }}
          >
            <Ionicons name="information-circle-outline" size={18} color={colors.textMuted} />
            <AppText variant="caption" color={colors.textMuted} style={{ flex: 1, lineHeight: 18 }}>
              {t('auth.register.driverNote')}
            </AppText>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </Screen>
  );
}


