import { useMemo } from 'react';
import { useColorScheme } from 'react-native';
import {
  COLORS,
  accentCssVars,
  getAccentPalette,
} from '@/constants/colors';
import { useAppSettings } from './use-settings';

export function useThemeColors() {
  const systemScheme = useColorScheme();
  const { data: settings } = useAppSettings();

  const preference = settings?.theme ?? 'system';
  const isDark =
    preference === 'dark' ||
    (preference === 'system' && systemScheme === 'dark');

  const palette = getAccentPalette(settings?.accentColor);
  const accentVars = useMemo(() => accentCssVars(palette), [palette]);

  return {
    isDark,
    preference,
    accent: palette.key,
    palette,
    accentVars,
    bg: isDark ? COLORS.darkBg : COLORS.lightBg,
    card: isDark ? COLORS.darkCard : COLORS.lightCard,
    border: isDark ? COLORS.darkBorder : COLORS.lightBorder,
    textPrimary: isDark ? COLORS.textPrimaryDark : COLORS.textPrimaryLight,
    textSecondary: isDark
      ? COLORS.textSecondaryDark
      : COLORS.textSecondaryLight,
    primary: palette.shades['600'],
    primaryDark: palette.shades['900'],
    primaryLight: palette.shades['100'],
    income: palette.shades['600'],
    expense: COLORS.expense,
    warning: COLORS.warning,
  };
}
