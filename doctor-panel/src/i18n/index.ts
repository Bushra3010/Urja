import { useCallback } from 'react';

import { useDoctor } from '@/store/DoctorStore';
import type { LanguageCode } from '@urja/shared/types';
import { en, hi, mr, type Dictionary, type StringKey } from './strings';

const dictionaries: Record<LanguageCode, Dictionary> = { en, hi, mr };

export const languages: { code: LanguageCode; label: string; native: string }[] = [
  { code: 'en', label: 'English', native: 'English' },
  { code: 'mr', label: 'Marathi', native: 'मराठी' },
  { code: 'hi', label: 'Hindi', native: 'हिन्दी' },
];

export function useT() {
  const { language } = useDoctor();
  return useCallback((key: StringKey) => dictionaries[language][key] ?? en[key], [language]);
}

export type { StringKey };
