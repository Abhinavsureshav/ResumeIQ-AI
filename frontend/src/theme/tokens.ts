export const Palette = {
  primary: '#6C4DFF',
  primaryDark: '#5535F0',
  primaryLight: '#8B73FF',
  secondary: '#A78BFA',
  accentBlue: '#3B82F6',
  accentCyan: '#06B6D4',
  darkBg: '#0F172A',
  darkSurface: '#1E293B',
  darkSurfaceElevated: '#273449',
  lightBg: '#F8FAFC',
  lightSurface: '#FFFFFF',
  lightSurfaceElevated: '#F1F5F9',
  success: '#10B981',
  warning: '#F59E0B',
  error: '#EF4444',
  info: '#3B82F6',
} as const;

export interface AppThemeColors {
  mode: 'light' | 'dark';
  background: string;
  surface: string;
  surfaceElevated: string;
  surfaceGlass: string;
  cardBorder: string;
  text: string;
  textSecondary: string;
  textMuted: string;
  primary: string;
  primarySoft: string;
  secondary: string;
  accentBlue: string;
  success: string;
  successSoft: string;
  warning: string;
  warningSoft: string;
  error: string;
  errorSoft: string;
  divider: string;
  shadowColor: string;
  tabBarBg: string;
}

export const LightTheme: AppThemeColors = {
  mode: 'light',
  background: '#F8FAFC',
  surface: '#FFFFFF',
  surfaceElevated: '#F1F5F9',
  surfaceGlass: 'rgba(255, 255, 255, 0.78)',
  cardBorder: 'rgba(15, 23, 42, 0.08)',
  text: '#0F172A',
  textSecondary: '#475569',
  textMuted: '#94A3B8',
  primary: '#6C4DFF',
  primarySoft: 'rgba(108, 77, 255, 0.11)',
  secondary: '#A78BFA',
  accentBlue: '#3B82F6',
  success: '#10B981',
  successSoft: 'rgba(16, 185, 129, 0.12)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.13)',
  error: '#EF4444',
  errorSoft: 'rgba(239, 68, 68, 0.12)',
  divider: 'rgba(15, 23, 42, 0.07)',
  shadowColor: '#0F172A',
  tabBarBg: 'rgba(255, 255, 255, 0.92)',
};

export const DarkTheme: AppThemeColors = {
  mode: 'dark',
  background: '#0F172A',
  surface: '#1E293B',
  surfaceElevated: '#263349',
  surfaceGlass: 'rgba(30, 41, 59, 0.78)',
  cardBorder: 'rgba(148, 163, 184, 0.16)',
  text: '#F8FAFC',
  textSecondary: '#CBD5E1',
  textMuted: '#64748B',
  primary: '#7C62FF',
  primarySoft: 'rgba(124, 98, 255, 0.18)',
  secondary: '#A78BFA',
  accentBlue: '#60A5FA',
  success: '#10B981',
  successSoft: 'rgba(16, 185, 129, 0.18)',
  warning: '#F59E0B',
  warningSoft: 'rgba(245, 158, 11, 0.18)',
  error: '#EF4444',
  errorSoft: 'rgba(239, 68, 68, 0.18)',
  divider: 'rgba(148, 163, 184, 0.12)',
  shadowColor: '#020617',
  tabBarBg: 'rgba(15, 23, 42, 0.92)',
};

export const FontFamilies = {
  headingExtraBold: 'PlusJakartaSans_800ExtraBold',
  headingBold: 'PlusJakartaSans_700Bold',
  headingSemiBold: 'PlusJakartaSans_600SemiBold',
  headingMedium: 'PlusJakartaSans_500Medium',
  bodyRegular: 'Inter_400Regular',
  bodyMedium: 'Inter_500Medium',
  bodySemiBold: 'Inter_600SemiBold',
  bodyBold: 'Inter_700Bold',
} as const;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
  xxxl: 32,
} as const;

export const Radii = {
  sm: 10,
  md: 14,
  lg: 20,
  xl: 26,
  pill: 999,
} as const;
