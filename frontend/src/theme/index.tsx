import React, { createContext, useContext, useMemo } from 'react';
import { useColorScheme } from 'react-native';

import {
  DarkTheme,
  LightTheme,
  type AppThemeColors,
} from '@/theme/tokens';
import type { ThemePreference } from '@/types/settings';

interface ThemeContextValue {
  colors: AppThemeColors;
  isDark: boolean;
  preference: ThemePreference;
}

const ThemeContext = createContext<ThemeContextValue>({
  colors: LightTheme,
  isDark: false,
  preference: 'system',
});

interface AppThemeProviderProps {
  preference: ThemePreference;
  children: React.ReactNode;
}

export function AppThemeProvider({ preference, children }: AppThemeProviderProps) {
  const systemScheme = useColorScheme();

  const value = useMemo<ThemeContextValue>(() => {
    const resolvedDark =
      preference === 'dark' || (preference === 'system' && systemScheme === 'dark');
    return {
      colors: resolvedDark ? DarkTheme : LightTheme,
      isDark: resolvedDark,
      preference,
    };
  }, [preference, systemScheme]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useAppTheme(): ThemeContextValue {
  return useContext(ThemeContext);
}
