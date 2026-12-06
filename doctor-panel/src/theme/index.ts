/**
 * URJA design tokens.
 * Style: professional healthcare (Practo-like): Urbanist type, the logo's green and orange, flat white cards.
 * Every screen reads from here so the brand stays consistent and can be re-skinned in one place.
 */
import {
  Urbanist_400Regular,
  Urbanist_500Medium,
  Urbanist_600SemiBold,
  Urbanist_700Bold,
  Urbanist_800ExtraBold,
  Urbanist_900Black,
} from '@expo-google-fonts/urbanist';

export const colors = {
  primary: '#1E8A3A', // logo green
  primaryDark: '#146B2B',
  primaryLight: '#E8F5EC',
  accent: '#F47B20', // logo orange
  accentLight: '#FFF1E6',
  lime: '#1E8A3A',
  background: '#F4F6F5', // light grey page
  surface: '#FFFFFF',
  surfaceMuted: '#F2F4F3',
  border: '#E3E7E5',
  text: '#1C2430',
  textMuted: '#667085',
  textFaint: '#98A2B3',
  onPrimary: '#FFFFFF',
  success: '#1E8A3A',
  successLight: '#E8F5EC',
  warning: '#B54708',
  warningLight: '#FFF4E5',
  danger: '#D92D20',
  dangerLight: '#FEECEB',
  info: '#175CD3',
  infoLight: '#EAF2FF',
  online: '#175CD3',
  offline: '#B54708',
  overlay: 'rgba(16, 24, 32, 0.45)',
} as const;

/** Flat brand fills (kept as two-stop arrays so existing gradient components render solid). */
export const gradients = {
  hero: ['#1E8A3A', '#1E8A3A'] as const,
  gold: ['#F47B20', '#F47B20'] as const,
  lime: ['#1E8A3A', '#1E8A3A'] as const,
  calm: ['#F4F6F5', '#F4F6F5'] as const,
};

/** Card backgrounds: plain white, Practo-style. */
export const pastels = ['#FFFFFF', '#FFFFFF', '#FFFFFF', '#FFFFFF'] as const;

export const brand = {
  green: colors.primary,
  orange: colors.accent,
} as const;

/** Urbanist files to load once at app start. */
export const fontFiles = {
  Urbanist_400Regular,
  Urbanist_500Medium,
  Urbanist_600SemiBold,
  Urbanist_700Bold,
  Urbanist_800ExtraBold,
  Urbanist_900Black,
};

type Weight = '300' | '400' | '500' | '600' | '700' | '800' | '900';
const families: Record<Weight, string> = {
  '300': 'Urbanist_400Regular',
  '400': 'Urbanist_400Regular',
  '500': 'Urbanist_500Medium',
  '600': 'Urbanist_600SemiBold',
  '700': 'Urbanist_700Bold',
  '800': 'Urbanist_800ExtraBold',
  '900': 'Urbanist_900Black',
};

/** Font family for a weight. Each Urbanist weight is its own family, so pair it with fontWeight. */
export function ff(weight: Weight | string = '400'): string {
  return families[weight as Weight] ?? families['400'];
}

const t = (fontSize: number, weight: Weight, extra?: { letterSpacing?: number }) => ({
  fontSize,
  fontWeight: weight,
  fontFamily: ff(weight),
  ...extra,
});

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { sm: 6, md: 10, lg: 12, xl: 16, pill: 999 } as const;

export const font = {
  h1: t(27, '700', { letterSpacing: -0.3 }),
  h2: t(21, '700', { letterSpacing: -0.2 }),
  h3: t(17, '700'),
  body: t(15, '500'),
  bodyStrong: t(15, '700'),
  small: t(13, '500'),
  smallStrong: t(13, '700'),
  tiny: t(11, '700', { letterSpacing: 0.3 }),
};

export const shadow = {
  card: {
    shadowColor: '#1A1C1E',
    shadowOpacity: 0.04,
    shadowRadius: 8,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
} as const;

export const theme = { colors, gradients, spacing, radius, font, shadow };
export type Theme = typeof theme;
