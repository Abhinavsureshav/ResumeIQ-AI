import AsyncStorage from '@react-native-async-storage/async-storage';

import {
  DEFAULT_DEV_BACKEND_URL,
  DEFAULT_PROD_BACKEND_URL,
} from '@/constants/validation';
import type { AppSettings } from '@/types/settings';

const SETTINGS_STORAGE_KEY = 'resumeiq.settings.v1';

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'system',
  animationsEnabled: true,
  hapticsEnabled: true,
  backendEnvironment: 'development',
  devBackendUrl: DEFAULT_DEV_BACKEND_URL,
  prodBackendUrl: DEFAULT_PROD_BACKEND_URL,
  saveHistoryConsent: false,
  onboardingCompleted: false,
};

export async function loadSettings(): Promise<AppSettings> {
  try {
    const raw = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
    if (!raw) return DEFAULT_SETTINGS;
    const parsed = JSON.parse(raw) as Partial<AppSettings>;
    return {
      ...DEFAULT_SETTINGS,
      ...parsed,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export async function saveSettings(settings: AppSettings): Promise<void> {
  await AsyncStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(settings));
}

export function getActiveBackendUrl(settings: AppSettings): string {
  return settings.backendEnvironment === 'production'
    ? settings.prodBackendUrl
    : settings.devBackendUrl;
}
