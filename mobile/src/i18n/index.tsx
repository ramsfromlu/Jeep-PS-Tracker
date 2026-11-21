import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { getLocales } from 'expo-localization';
import { en, fil, type TranslationKey } from './translations';

export type Language = 'en' | 'fil';

const LANGUAGE_KEY = 'jeep.language';
const dictionaries: Record<Language, Record<string, string>> = { en, fil };

function interpolate(template: string, options?: Record<string, string | number>): string {
  if (!options) return template;
  return template.replace(/\{\{(\w+)\}\}/g, (_match, key: string) =>
    Object.prototype.hasOwnProperty.call(options, key) ? String(options[key]) : `{{${key}}}`,
  );
}

export function detectLanguage(): Language {
  const locales = getLocales();
  const tag = locales[0]?.languageCode?.toLowerCase() ?? 'en';
  return tag === 'fil' || tag === 'tl' ? 'fil' : 'en';
}

export function translate(key: TranslationKey, options?: Record<string, string | number>): string {
  return interpolate(dictionaries.en[key] ?? String(key), options);
}

interface I18nContextValue {
  language: Language;
  setLanguage: (language: Language) => void;
  t: (key: TranslationKey, options?: Record<string, string | number>) => string;
}

const I18nContext = createContext<I18nContextValue | null>(null);

export function I18nProvider({ children }: { children: ReactNode }): ReactNode {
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

  const setLanguage = useCallback((next: Language) => {
    setLanguageState(next);
    void AsyncStorage.setItem(LANGUAGE_KEY, next);
  }, []);

  const t = useCallback(
    (key: TranslationKey, options?: Record<string, string | number>) => {
      const dictionary = dictionaries[language] ?? dictionaries.en;
      const template = dictionary[key] ?? dictionaries.en[key] ?? String(key);
      return interpolate(template, options);
    },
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
