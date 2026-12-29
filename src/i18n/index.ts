import { createContext, useCallback, useContext } from 'react';
import type { LanguageCode } from '../types/models';
import { jaDictionary, type Dictionary, type TranslationKey } from './ja';

const DICTIONARIES: Partial<Record<LanguageCode, Dictionary>> = {
  ja: jaDictionary,
  // Phase 4 (2026-12-29_english-localization-i18n.md) will populate 'en'.
  // Until then, UI display falls back to 'ja' per REQUIREMENTS.md §2.4.
};

export function translate(
  lang: LanguageCode,
  key: TranslationKey,
  params?: Record<string, string | number>,
): string {
  const dict = DICTIONARIES[lang] ?? jaDictionary;
  const template = dict[key] ?? jaDictionary[key] ?? key;
  if (!params) return template;
  return template.replace(/\{(\w+)\}/g, (_, token: string) => {
    const val = params[token];
    return val !== undefined ? String(val) : `{${token}}`;
  });
}

export interface I18nContextValue {
  lang: LanguageCode;
  t: (key: TranslationKey, params?: Record<string, string | number>) => string;
}

export const I18nContext = createContext<I18nContextValue>({
  lang: 'ja',
  t: (key, params) => translate('ja', key, params),
});

export function useTranslation(): I18nContextValue {
  return useContext(I18nContext);
}

export function useCreateI18nValue(lang: LanguageCode): I18nContextValue {
  const t = useCallback(
    (key: TranslationKey, params?: Record<string, string | number>) =>
      translate(lang, key, params),
    [lang],
  );
  return { lang, t };
}

export type { TranslationKey };
