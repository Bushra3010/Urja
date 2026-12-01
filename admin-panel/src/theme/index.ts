/**
 * URJA design tokens.
 * Style: Urbanist type, charcoal + sunflower yellow + lime on a soft grey canvas, pastel cards.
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
  primary: '#1E2124', // charcoal
  primaryDark: '#0F1113',
  primaryLight: '#F1F2F0',
  accent: '#F7B500', // sunflower yellow
  accentLight: '#FFF5D6',
  lime: '#A9C23A',
  background: '#F3F4F2', // soft grey canvas
  surface: '#FFFFFF',
  surfaceMuted: '#F1F2F0',
  border: '#E8EAE7',
  text: '#1A1C1E',
  textMuted: '#7D8388',
  textFaint: '#AEB3B7',
  onPrimary: '#FFFFFF',
  success: '#2BA84A',
  successLight: '#E5F5E9',
  warning: '#C98A00',
  warningLight: '#FFF4D6',
  danger: '#E5484D',
  dangerLight: '#FDECEC',
  info: '#3B82F6',
  infoLight: '#E8F0FE',
  online: '#3B82F6',
  offline: '#B7791F',
  overlay: 'rgba(20, 22, 24, 0.45)',
} as const;

export const gradients = {
  hero: ['#2E3337', '#141618'] as const, // charcoal
  gold: ['#FFCB33', '#F5A700'] as const, // sunflower
  lime: ['#D7DF4A', '#9BB72B'] as const, // arrow buttons
  calm: ['#F7F8F6', '#F3F4F2'] as const,
};

/** Pastel card tints from the style reference (cycle through them for doctor cards). */
export const pastels = ['#F7E7F3', '#E8EBF7', '#E4F3E8', '#FFF3D9'] as const;

export const brand = {
  charcoal: colors.primary,
  yellow: colors.accent,
  lime: colors.lime,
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

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;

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
    shadowOpacity: 0.05,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
} as const;

export const theme = { colors, gradients, spacing, radius, font, shadow };
export type Theme = typeof theme;
