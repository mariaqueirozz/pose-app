// Cores da marca POSE
export const BRAND = {
  cream: '#F5F0EA',
  ink: '#1B1B1B',
  gray: '#898884',
};

export const THEMES = {
  light: {
    bone: BRAND.cream,
    sand: '#DEDAD4',
    taupe: BRAND.gray,
    stone: '#6B6A66',
    ink: BRAND.ink,
    accent: BRAND.ink,
    onAccent: BRAND.cream,
    danger: '#A23B32',
    card: '#FFFFFF',
    border: '#DEDAD4',
  },

  dark: {
    bone: BRAND.ink,
    sand: '#3A3A39',
    taupe: BRAND.gray,
    stone: '#A9A7A2',
    ink: BRAND.cream,
    accent: BRAND.cream,
    onAccent: BRAND.ink,
    danger: '#E58A7F',
    card: '#262626',
    border: '#3A3A39',
  },
};

// Mantém as cores atuais para as telas que ainda não foram adaptadas.
export const COLORS = THEMES.light;

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  lg: 24,
  xl: 32,
  xxl: 48,
};

export const RADIUS = {
  card: 16,
  button: 40,
};