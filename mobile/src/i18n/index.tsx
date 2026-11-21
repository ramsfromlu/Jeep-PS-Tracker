import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { I18n } from 'i18n-js';
import { en, fil, type TranslationKey } from './translations';

export type Language = 'en' | 'fil';

const LANGUAGE_KEY = 'jeep.language';

const i18n = new I18n({ en, fil });
i18n.enableFallback = true;
i18n.defaultLocale = 'en';
i18n.locale = 'en';
console.log('I18N DEBUG', i18n.locale, Object.keys(i18n.translations || {}), i18n.t('common.appName'));

type TranslateOptions = Record<string, string | number>;

interface I18nContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey, options?: TranslateOptions) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function detectLanguage(): Language {
  const locales = getLocales();
  const tag = locales[0]?.languageCode?.toLowerCase() ?? 'en';
  return tag === 'fil' || tag === 'tl' ? 'fil' : 'en';
}

export function translate(key: TranslationKey, options?: TranslateOptions): string {
  return i18n.t(key, options);
}

export function I18nProvider({ children }: { children: ReactNode }) {
  const [language, setLanguageState] = useState<Language>(detectLanguage);

  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(LANGUAGE_KEY)
      .then((raw) => {
        if (!active) return;
        if (raw === 'en' || raw === 'fil') setLanguageState(raw);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    i18n.locale = language;
  }, [language]);

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    void AsyncStorage.setItem(LANGUAGE_KEY, next);
  }, []);

  const t = useCallback(
    (key: TranslationKey, options?: TranslateOptions) => i18n.t(key, options),
    // The locale is applied through i18n.locale, which this state drives.
    [language],
  );

  const value = useMemo<I18nContextValue>(
    () => ({ language, setLanguage, t }),
    [language, setLanguage, t],
  );

  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n(): I18nContextValue {
  const context = useContext(I18nContext);
  if (!context) throw new Error('useI18n must be used inside I18nProvider');
  return context;
}


