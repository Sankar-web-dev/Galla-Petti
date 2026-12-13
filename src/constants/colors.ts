export const COLORS = {
  primary: '#16A34A',
  primaryDark: '#14532D',
  primaryLight: '#DCFCE7',
  income: '#16A34A',
  expense: '#DC2626',
  warning: '#F59E0B',
  lightBg: '#F8FAFC',
  lightCard: '#FFFFFF',
  lightBorder: '#E2E8F0',
  darkBg: '#0F172A',
  darkCard: '#1E293B',
  darkBorder: '#334155',
  textPrimaryLight: '#0F172A',
  textSecondaryLight: '#64748B',
  textPrimaryDark: '#F8FAFC',
  textSecondaryDark: '#94A3B8',
} as const;

export const SPENDING_LEVEL_COLORS = {
  light: {
    none: { bg: '#DCFCE7', text: '#166534', border: '#BBF7D0' },
    tier1: { bg: '#DBEAFE', text: '#1E40AF', border: '#BFDBFE' },
    tier2: { bg: '#FEF9C3', text: '#854D0E', border: '#FEF08A' },
    tier3: { bg: '#FFEDD5', text: '#9A3412', border: '#FED7AA' },
    tier4: { bg: '#FEE2E2', text: '#991B1B', border: '#FECACA' },
    future: { bg: '#F1F5F9', text: '#94A3B8', border: '#E2E8F0' },
    outside: { bg: 'transparent', text: '#CBD5E1', border: 'transparent' },
  },
  dark: {
    none: { bg: '#14532D', text: '#86EFAC', border: '#166534' },
    tier1: { bg: '#1E3A8A', text: '#93C5FD', border: '#1D4ED8' },
    tier2: { bg: '#713F12', text: '#FDE047', border: '#854D0E' },
    tier3: { bg: '#7C2D12', text: '#FDBA74', border: '#9A3412' },
    tier4: { bg: '#7F1D1D', text: '#FCA5A5', border: '#991B1B' },
    future: { bg: '#1E293B', text: '#64748B', border: '#334155' },
    outside: { bg: 'transparent', text: '#475569', border: 'transparent' },
  },
} as const;

export const CATEGORY_COLOR_PALETTE = [
  '#16A34A',
  '#DC2626',
  '#2563EB',
  '#D97706',
  '#9333EA',
  '#0891B2',
  '#DB2777',
  '#EA580C',
  '#4F46E5',
  '#0D9488',
  '#65A30D',
  '#64748B',
] as const;

export const CHART_PALETTE = [
  '#16A34A',
  '#2563EB',
  '#F59E0B',
  '#DC2626',
  '#8B5CF6',
  '#06B6D4',
  '#EC4899',
  '#EA580C',
  '#10B981',
  '#6366F1',
  '#84CC16',
  '#64748B',
] as const;

// ── Accent palettes ──────────────────────────────────────────────────────────
// The app themes every `*-green-*` NativeWind class through `--accent-*` CSS
// variables (see tailwind.config.js). Switching the selected palette only
// changes the values of those variables at the root view.

export type AccentKey =
  | 'green'
  | 'indigo'
  | 'violet'
  | 'teal'
  | 'orange'
  | 'rose';

export type AccentShade =
  | '50'
  | '100'
  | '200'
  | '300'
  | '400'
  | '500'
  | '600'
  | '700'
  | '800'
  | '900'
  | '950';

export interface AccentPalette {
  key: AccentKey;
  label: string;
  /** Representative shade used for the settings swatch */
  swatch: string;
  shades: Record<AccentShade, string>;
}

export const ACCENT_PALETTES: AccentPalette[] = [
  {
    key: 'green',
    label: 'Green',
    swatch: '#16A34A',
    shades: {
      '50': '#F0FDF4',
      '100': '#DCFCE7',
      '200': '#BBF7D0',
      '300': '#86EFAC',
      '400': '#4ADE80',
      '500': '#22C55E',
      '600': '#16A34A',
      '700': '#15803D',
      '800': '#166534',
      '900': '#14532D',
      '950': '#052E16',
    },
  },
  {
    key: 'indigo',
    label: 'Indigo',
    swatch: '#4F46E5',
    shades: {
      '50': '#EEF2FF',
      '100': '#E0E7FF',
      '200': '#C7D2FE',
      '300': '#A5B4FC',
      '400': '#818CF8',
      '500': '#6366F1',
      '600': '#4F46E5',
      '700': '#4338CA',
      '800': '#3730A3',
      '900': '#312E81',
      '950': '#1E1B4B',
    },
  },
  {
    key: 'violet',
    label: 'Violet',
    swatch: '#7C3AED',
    shades: {
      '50': '#F5F3FF',
      '100': '#EDE9FE',
      '200': '#DDD6FE',
      '300': '#C4B5FD',
      '400': '#A78BFA',
      '500': '#8B5CF6',
      '600': '#7C3AED',
      '700': '#6D28D9',
      '800': '#5B21B6',
      '900': '#4C1D95',
      '950': '#2E1065',
    },
  },
  {
    key: 'teal',
    label: 'Teal',
    swatch: '#0D9488',
    shades: {
      '50': '#F0FDFA',
      '100': '#CCFBF1',
      '200': '#99F6E4',
      '300': '#5EEAD4',
      '400': '#2DD4BF',
      '500': '#14B8A6',
      '600': '#0D9488',
      '700': '#0F766E',
      '800': '#115E59',
      '900': '#134E4A',
      '950': '#042F2E',
    },
  },
  {
    key: 'orange',
    label: 'Orange',
    swatch: '#EA580C',
    shades: {
      '50': '#FFF7ED',
      '100': '#FFEDD5',
      '200': '#FED7AA',
      '300': '#FDBA74',
      '400': '#FB923C',
      '500': '#F97316',
      '600': '#EA580C',
      '700': '#C2410C',
      '800': '#9A3412',
      '900': '#7C2D12',
      '950': '#431407',
    },
  },
  {
    key: 'rose',
    label: 'Rose',
    swatch: '#E11D48',
    shades: {
      '50': '#FFF1F2',
      '100': '#FFE4E6',
      '200': '#FECDD3',
      '300': '#FDA4AF',
      '400': '#FB7185',
      '500': '#F43F5E',
      '600': '#E11D48',
      '700': '#BE123C',
      '800': '#9F1239',
      '900': '#881337',
      '950': '#4C0519',
    },
  },
];

export const DEFAULT_ACCENT_KEY: AccentKey = 'green';

export function getAccentPalette(key: string | null | undefined): AccentPalette {
  return (
    ACCENT_PALETTES.find((p) => p.key === key) ??
    ACCENT_PALETTES.find((p) => p.key === DEFAULT_ACCENT_KEY)!
  );
}

/** CSS variable map to be passed to NativeWind's `vars()` at the app root. */
export function accentCssVars(
  palette: AccentPalette,
): Record<`--accent-${AccentShade}`, string> {
  const vars = {} as Record<`--accent-${AccentShade}`, string>;
  for (const [shade, value] of Object.entries(palette.shades)) {
    vars[`--accent-${shade as AccentShade}`] = value;
  }
  return vars;
}
