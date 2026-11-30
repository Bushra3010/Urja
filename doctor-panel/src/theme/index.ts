/**
 * URJA design tokens.
 * Brand: deep herbal green + saffron gold on a warm ivory canvas.
 * Every screen reads from here so the brand stays consistent and can be re-skinned in one place.
 */
export const colors = {
  primary: '#1F5A43', // herbal green
  primaryDark: '#143D2D',
  primaryLight: '#E6F0EA',
  accent: '#C8902E', // saffron gold
  accentLight: '#FBF1DE',
  background: '#FAF7F1', // warm ivory
  surface: '#FFFFFF',
  surfaceMuted: '#F3EEE4',
  border: '#E7E0D2',
  text: '#1B2420',
  textMuted: '#5E6B64',
  textFaint: '#8E9993',
  onPrimary: '#FFFFFF',
  success: '#2E7D4F',
  successLight: '#E3F3E8',
  warning: '#B7791F',
  warningLight: '#FDF3DC',
  danger: '#B42318',
  dangerLight: '#FDECEA',
  info: '#2B6CB0',
  infoLight: '#E6EFFA',
  online: '#2B6CB0',
  offline: '#7A4E1D',
  overlay: 'rgba(20, 30, 25, 0.45)',
} as const;

export const gradients = {
  hero: ['#1F5A43', '#2F7A5B'] as const,
  gold: ['#C8902E', '#E0B25A'] as const,
  calm: ['#E6F0EA', '#FAF7F1'] as const,
};

export const spacing = { xxs: 2, xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24, xxxl: 32 } as const;

export const radius = { sm: 8, md: 12, lg: 16, xl: 22, pill: 999 } as const;

export const font = {
  h1: { fontSize: 26, fontWeight: '700' as const, letterSpacing: -0.3 },
  h2: { fontSize: 21, fontWeight: '700' as const, letterSpacing: -0.2 },
  h3: { fontSize: 17, fontWeight: '700' as const },
  body: { fontSize: 15, fontWeight: '400' as const },
  bodyStrong: { fontSize: 15, fontWeight: '600' as const },
  small: { fontSize: 13, fontWeight: '400' as const },
  smallStrong: { fontSize: 13, fontWeight: '600' as const },
  tiny: { fontSize: 11, fontWeight: '600' as const, letterSpacing: 0.3 },
};

export const shadow = {
  card: {
    shadowColor: '#1B2420',
    shadowOpacity: 0.06,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 4 },
    elevation: 2,
  },
} as const;

export const theme = { colors, gradients, spacing, radius, font, shadow };
export type Theme = typeof theme;
