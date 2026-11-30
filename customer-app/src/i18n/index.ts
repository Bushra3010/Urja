import { useCallback } from 'react';

import { useApp } from '@/store/AppStore';
import type { LanguageCode } from '@/types';
import { en, hi, mr, type Dictionary, type StringKey } from './strings';

const dictionaries: Record<LanguageCode, Dictionary> = { en, hi, mr };

export const languages: { code: LanguageCode; label: string; native: string }[] = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'mr', label: 'Marathi', native: 'मराठी' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
];

export function translate(lang: LanguageCode, key: StringKey) {
  return dictionaries[lang][key] ?? en[key];
}

export function useT() {
  const { language } = useApp();
  return useCallback((key: StringKey) => translate(language, key), [language]);
}

export type { StringKey };
