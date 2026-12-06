import AsyncStorage from '@react-native-async-storage/async-storage';
import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

import type { AuthSessionResponse, AuthUser } from '@/types/api';

const SECURE_API_KEY_STORAGE = 'resumeiq_dev_api_key_v1';
const SECURE_SESSION_STORAGE = 'resumeiq_auth_session_v1';
const WEB_FALLBACK_SESSION_KEY = 'resumeiq_web_session_api_key_v1';
const WEB_FALLBACK_AUTH_SESSION = 'resumeiq_web_auth_session_v1';

export type AuthStrategy = 'api_key' | 'bearer_token' | 'none';

export interface StoredAuthSession {
  accessToken: string;
  expiresAtMs: number;
  user: AuthUser;
}

export interface AuthProvider {
  getStrategy(): Promise<AuthStrategy>;
  getAuthHeaders(): Promise<Record<string, string>>;
  hasCredentials(): Promise<boolean>;
  getSession(): Promise<StoredAuthSession | null>;
  setSession(response: AuthSessionResponse): Promise<StoredAuthSession>;
  clearSession(): Promise<void>;
  getStoredApiKey(): Promise<string | null>;
  setApiKey(apiKey: string): Promise<void>;
  clearCredentials(): Promise<void>;
}

async function readSecureItem(secureKey: string, webKey: string): Promise<string | null> {
  try {
    if (Platform.OS === 'web') {
      return await AsyncStorage.getItem(webKey);
    }
    return await SecureStore.getItemAsync(secureKey);
  } catch {
    return null;
  }
}

async function writeSecureItem(
  secureKey: string,
  webKey: string,
  value: string
): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.setItem(webKey, value);
    return;
  }
  await SecureStore.setItemAsync(secureKey, value, {
    keychainAccessible: SecureStore.AFTER_FIRST_UNLOCK,
  });
}

async function deleteSecureItem(secureKey: string, webKey: string): Promise<void> {
  if (Platform.OS === 'web') {
    await AsyncStorage.removeItem(webKey);
    return;
  }
  await SecureStore.deleteItemAsync(secureKey);
}

/**
 * Auth provider supporting signed Bearer user/guest sessions as well as
 * optional developer X-API-Key overrides stored encrypted in Expo SecureStore.
 */
class SecureSessionAuthProvider implements AuthProvider {
  async getSession(): Promise<StoredAuthSession | null> {
    const raw = await readSecureItem(SECURE_SESSION_STORAGE, WEB_FALLBACK_AUTH_SESSION);
    if (!raw) return null;
    try {
      const parsed = JSON.parse(raw) as StoredAuthSession;
      if (
        !parsed ||
        typeof parsed.accessToken !== 'string' ||
        typeof parsed.expiresAtMs !== 'number'
      ) {
        return null;
      }
      // Treat tokens expiring within the next 60s as expired
      if (parsed.expiresAtMs <= Date.now() + 60_000) {
        await this.clearSession();
        return null;
      }
      return parsed;
    } catch {
      return null;
    }
  }

  async setSession(response: AuthSessionResponse): Promise<StoredAuthSession> {
    const ttlMs = Math.max(60, response.expires_in || 3600) * 1000;
    const session: StoredAuthSession = {
      accessToken: response.access_token,
      expiresAtMs: Date.now() + ttlMs,
      user: response.user,
    };
    await writeSecureItem(
      SECURE_SESSION_STORAGE,
      WEB_FALLBACK_AUTH_SESSION,
      JSON.stringify(session)
    );
    return session;
  }

  async clearSession(): Promise<void> {
    await deleteSecureItem(SECURE_SESSION_STORAGE, WEB_FALLBACK_AUTH_SESSION);
  }

  async getStoredApiKey(): Promise<string | null> {
    const value = await readSecureItem(SECURE_API_KEY_STORAGE, WEB_FALLBACK_SESSION_KEY);
    return value ? value.trim() : null;
  }

  async setApiKey(apiKey: string): Promise<void> {
    const trimmed = apiKey.trim();
    if (!trimmed) {
      throw new Error('API key cannot be empty.');
    }
    await writeSecureItem(SECURE_API_KEY_STORAGE, WEB_FALLBACK_SESSION_KEY, trimmed);
  }

  async clearCredentials(): Promise<void> {
    await deleteSecureItem(SECURE_API_KEY_STORAGE, WEB_FALLBACK_SESSION_KEY);
  }

  async getStrategy(): Promise<AuthStrategy> {
    const session = await this.getSession();
    if (session) return 'bearer_token';
    const key = await this.getStoredApiKey();
    if (key) return 'api_key';
    return 'none';
  }

  async hasCredentials(): Promise<boolean> {
    const strategy = await this.getStrategy();
    return strategy !== 'none';
  }

  async getAuthHeaders(): Promise<Record<string, string>> {
    const session = await this.getSession();
    if (session?.accessToken) {
      return {
        Authorization: `Bearer ${session.accessToken}`,
      };
    }
    const key = await this.getStoredApiKey();
    if (key) {
      return {
        'X-API-Key': key,
      };
    }
    return {};
  }
}

export const authService: AuthProvider = new SecureSessionAuthProvider();
