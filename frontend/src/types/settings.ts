export type ThemePreference = 'system' | 'light' | 'dark';

export type BackendEnvironment = 'development' | 'production';

export interface AppSettings {
  theme: ThemePreference;
  animationsEnabled: boolean;
  hapticsEnabled: boolean;
  backendEnvironment: BackendEnvironment;
  devBackendUrl: string;
  prodBackendUrl: string;
  saveHistoryConsent: boolean;
  onboardingCompleted: boolean;
}
