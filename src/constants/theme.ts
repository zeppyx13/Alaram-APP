/**
 * SnapWake design tokens — dark only.
 *
 * Single source of truth for colors, spacing, radii, fonts and shadows.
 * Screens must consume these tokens instead of hardcoding raw hex values.
 *
 * Font note: target font is "Alan Sans" but no asset is bundled yet.
 * Tokens point at the system font for now; swap them once the font files
 * land under `assets/fonts` and are loaded via `expo-font`.
 */

export const Colors = {
  background: '#0D2B2B',
  backgroundDeep: '#082020',
  surface: '#123C3C',
  surfaceSoft: '#1A4646',
  card: '#123C3C',
  cardWarm: '#BA9C70',
  primary: '#E2C293',
  primarySoft: '#F4E0C0',
  accent: '#BA9C70',
  darkBrown: '#332813',
  text: '#F4E0C0',
  textMuted: '#BA9C70',
  textSubtle: 'rgba(244, 224, 192, 0.68)',
  border: 'rgba(244, 224, 192, 0.10)',
  overlay: 'rgba(0, 0, 0, 0.35)',
  danger: '#E57373',
  success: '#8FD6A3',
  white: '#FFFFFF',
  black: '#000000',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 40,
} as const;

export const Radius = {
  sm: 10,
  md: 16,
  lg: 24,
  xl: 32,
  pill: 999,
} as const;

export const Fonts = {
  regular: 'System',
  medium: 'System',
  semibold: 'System',
  bold: 'System',
} as const;

export const Shadows = {
  card: {
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 8 },
    elevation: 3,
  },
} as const;

export type ColorToken = keyof typeof Colors;
