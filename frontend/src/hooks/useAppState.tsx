import Constants from 'expo-constants';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';

import { DEFAULT_DEV_BACKEND_URL } from '@/constants/validation';

import {
  checkBackendHealth,
  loginUserAccount,
  registerUserAccount,
  startGuestSession,
} from '@/services/apiClient';
import { authService, type AuthStrategy } from '@/services/authService';
import {
  appendHistoryItem,
  clearHistory as clearHistoryStorage,
  createHistoryItem,
  deleteHistoryItem,
  loadHistory,
} from '@/storage/historyStorage';
import {
  DEFAULT_SETTINGS,
  getActiveBackendUrl,
  loadSettings,
  saveSettings,
} from '@/storage/preferences';
import type { AnalysisResponse, AuthUser } from '@/types/api';
import type { AnalysisHistoryItem } from '@/types/history';
import type { AppSettings } from '@/types/settings';
import type { AnalysisDraft, JobDescriptionMode, PickedDocument } from '@/types/upload';

export type BackendConnectionState = 'unknown' | 'checking' | 'connected' | 'unreachable';

interface ActiveResultSession {
  id: string;
  createdAt: string;
  result: AnalysisResponse;
  savedToHistory: boolean;
}

interface AppStateContextValue {
  isHydrated: boolean;
  settings: AppSettings;
  activeBackendUrl: string;
  hasApiKey: boolean;
  authStrategy: AuthStrategy;
  authUser: AuthUser | null;
  backendStatus: BackendConnectionState;
  lastHealthCheckMessage: string | null;
  history: AnalysisHistoryItem[];
  draft: AnalysisDraft;
  activeSession: ActiveResultSession | null;

  updateSettings: (patch: Partial<AppSettings>) => Promise<void>;
  refreshAuthStatus: () => Promise<boolean>;
  signIn: (email: string, password: string) => Promise<AuthUser>;
  signUp: (name: string, email: string, password: string) => Promise<AuthUser>;
  continueAsGuest: () => Promise<AuthUser>;
  signOut: () => Promise<void>;
  refreshBackendHealth: (overrideUrl?: string) => Promise<boolean>;

  setResumeFile: (file: PickedDocument | null) => void;
  setJdMode: (mode: JobDescriptionMode) => void;
  setJdText: (text: string) => void;
  setJdFile: (file: PickedDocument | null) => void;
  setAiProcessingConsent: (consent: boolean) => void;
  resetDraft: () => void;

  recordAnalysisSuccess: (result: AnalysisResponse) => Promise<ActiveResultSession>;
  saveActiveSessionToHistory: () => Promise<boolean>;
  getResultById: (id: string) => ActiveResultSession | null;
  removeHistoryItem: (id: string) => Promise<void>;
  clearAllHistory: () => Promise<void>;
}

const INITIAL_DRAFT: AnalysisDraft = {
  resumeFile: null,
  jdMode: 'text',
  jdText: '',
  jdFile: null,
  aiProcessingConsent: false,
};

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function getDetectedExpoHostBackendUrl(): string | null {
  const candidates = [
    Constants.expoConfig?.hostUri,
    Constants.expoGoConfig?.debuggerHost,
    Constants.linkingUri,
    (Constants as unknown as { manifest2?: { extra?: { expoClient?: { hostUri?: string } } } })
      .manifest2?.extra?.expoClient?.hostUri,
  ];

  for (const raw of candidates) {
    if (!raw || typeof raw !== 'string') continue;
    const withoutScheme = raw.replace(/^[a-zA-Z+.-]+:\/\//, '');
    const hostPort = withoutScheme.split('/')[0];
    const host = hostPort.split(':')[0]?.trim();
    if (host && host !== 'localhost' && host !== '127.0.0.1' && !host.includes('exp.direct')) {
      return `http://${host}:8000`;
    }
  }
  return null;
}

export function AppStateProvider({ children }: { children: React.ReactNode }) {
  const [isHydrated, setIsHydrated] = useState(false);
  const [settings, setSettings] = useState<AppSettings>(DEFAULT_SETTINGS);
  const [hasApiKey, setHasApiKey] = useState(false);
  const [authStrategy, setAuthStrategy] = useState<AuthStrategy>('none');
  const [authUser, setAuthUser] = useState<AuthUser | null>(null);
  const [backendStatus, setBackendStatus] = useState<BackendConnectionState>('unknown');
  const [lastHealthCheckMessage, setLastHealthCheckMessage] = useState<string | null>(null);
  const [history, setHistory] = useState<AnalysisHistoryItem[]>([]);
  const [draft, setDraft] = useState<AnalysisDraft>(INITIAL_DRAFT);
  const [activeSession, setActiveSession] = useState<ActiveResultSession | null>(null);

  const activeBackendUrl = useMemo(() => getActiveBackendUrl(settings), [settings]);

  useEffect(() => {
    let mounted = true;
    async function hydrate() {
      try {
        const [loadedSettings, loadedHistory, storedKey, storedSession, strategy] =
          await Promise.all([
            loadSettings(),
            loadHistory(),
            authService.getStoredApiKey(),
            authService.getSession(),
            authService.getStrategy(),
          ]);
        if (!mounted) return;
        const detectedUrl = getDetectedExpoHostBackendUrl();
        const resolvedSettings =
          loadedSettings.devBackendUrl === DEFAULT_DEV_BACKEND_URL && detectedUrl
            ? { ...loadedSettings, devBackendUrl: detectedUrl }
            : loadedSettings;
        setSettings(resolvedSettings);
        setHistory(loadedHistory);
        setHasApiKey(Boolean(storedKey));
        setAuthStrategy(strategy);
        setAuthUser(storedSession?.user ?? null);
      } finally {
        if (mounted) setIsHydrated(true);
      }
    }
    hydrate();
    return () => {
      mounted = false;
    };
  }, []);

  const updateSettings = useCallback(
    async (patch: Partial<AppSettings>) => {
      setSettings((prev) => {
        const next = { ...prev, ...patch };
        saveSettings(next).catch(() => {});
        return next;
      });
    },
    []
  );

  const refreshAuthStatus = useCallback(async () => {
    const [storedKey, storedSession, strategy] = await Promise.all([
      authService.getStoredApiKey(),
      authService.getSession(),
      authService.getStrategy(),
    ]);
    setHasApiKey(Boolean(storedKey));
    setAuthStrategy(strategy);
    setAuthUser(storedSession?.user ?? null);
    return strategy !== 'none';
  }, []);

  const signIn = useCallback(
    async (email: string, password: string) => {
      const resp = await loginUserAccount(activeBackendUrl, { email, password });
      await refreshAuthStatus();
      return resp.user;
    },
    [activeBackendUrl, refreshAuthStatus]
  );

  const signUp = useCallback(
    async (name: string, email: string, password: string) => {
      const resp = await registerUserAccount(activeBackendUrl, { name, email, password });
      await refreshAuthStatus();
      return resp.user;
    },
    [activeBackendUrl, refreshAuthStatus]
  );

  const continueAsGuest = useCallback(async () => {
    const resp = await startGuestSession(activeBackendUrl);
    await refreshAuthStatus();
    return resp.user;
  }, [activeBackendUrl, refreshAuthStatus]);

  const signOut = useCallback(async () => {
    await authService.clearSession();
    await refreshAuthStatus();
  }, [refreshAuthStatus]);

  const refreshBackendHealth = useCallback(
    async (overrideUrl?: string) => {
      const targetUrl = overrideUrl || activeBackendUrl;
      setBackendStatus('checking');
      try {
        const res = await checkBackendHealth(targetUrl);
        const healthy = res.status?.toLowerCase() === 'healthy';
        setBackendStatus(healthy ? 'connected' : 'unreachable');
        setLastHealthCheckMessage(
          healthy
            ? `Backend reachable at ${targetUrl}`
            : `Unexpected health status: ${res.status}`
        );
        return healthy;
      } catch (error) {
        setBackendStatus('unreachable');
        setLastHealthCheckMessage(
          error instanceof Error ? error.message : 'Unable to reach backend server.'
        );
        return false;
      }
    },
    [activeBackendUrl]
  );

  const setResumeFile = useCallback((resumeFile: PickedDocument | null) => {
    setDraft((prev) => ({ ...prev, resumeFile }));
  }, []);

  const setJdMode = useCallback((jdMode: JobDescriptionMode) => {
    setDraft((prev) => ({ ...prev, jdMode }));
  }, []);

  const setJdText = useCallback((jdText: string) => {
    setDraft((prev) => ({ ...prev, jdText }));
  }, []);

  const setJdFile = useCallback((jdFile: PickedDocument | null) => {
    setDraft((prev) => ({ ...prev, jdFile }));
  }, []);

  const setAiProcessingConsent = useCallback((aiProcessingConsent: boolean) => {
    setDraft((prev) => ({ ...prev, aiProcessingConsent }));
  }, []);

  const resetDraft = useCallback(() => {
    setDraft(INITIAL_DRAFT);
  }, []);

  const recordAnalysisSuccess = useCallback(
    async (result: AnalysisResponse): Promise<ActiveResultSession> => {
      const shouldSave = settings.saveHistoryConsent;
      const item = createHistoryItem(result, shouldSave);

      let savedToHistory = false;
      if (shouldSave) {
        try {
          const updated = await appendHistoryItem(item, true);
          setHistory(updated);
          savedToHistory = true;
        } catch {
          savedToHistory = false;
        }
      }

      const session: ActiveResultSession = {
        id: item.id,
        createdAt: item.createdAt,
        result,
        savedToHistory,
      };
      setActiveSession(session);
      return session;
    },
    [settings.saveHistoryConsent]
  );

  const saveActiveSessionToHistory = useCallback(async () => {
    if (!activeSession) return false;
    const item = createHistoryItem(activeSession.result, true);
    const updatedItem: AnalysisHistoryItem = {
      ...item,
      id: activeSession.id,
      createdAt: activeSession.createdAt,
    };
    const nextHistory = await appendHistoryItem(updatedItem, true);
    setHistory(nextHistory);
    setActiveSession((prev) => (prev ? { ...prev, savedToHistory: true } : prev));
    return true;
  }, [activeSession]);

  const getResultById = useCallback(
    (id: string): ActiveResultSession | null => {
      if (activeSession && (activeSession.id === id || id === 'current')) {
        return activeSession;
      }
      const match = history.find((item) => item.id === id);
      if (!match) return null;
      return {
        id: match.id,
        createdAt: match.createdAt,
        result: match.result,
        savedToHistory: true,
      };
    },
    [activeSession, history]
  );

  const removeHistoryItem = useCallback(async (id: string) => {
    const next = await deleteHistoryItem(id);
    setHistory(next);
    setActiveSession((prev) =>
      prev && prev.id === id ? { ...prev, savedToHistory: false } : prev
    );
  }, []);

  const clearAllHistory = useCallback(async () => {
    await clearHistoryStorage();
    setHistory([]);
    setActiveSession((prev) => (prev ? { ...prev, savedToHistory: false } : prev));
  }, []);

  const value = useMemo<AppStateContextValue>(
    () => ({
      isHydrated,
      settings,
      activeBackendUrl,
      hasApiKey,
      authStrategy,
      authUser,
      backendStatus,
      lastHealthCheckMessage,
      history,
      draft,
      activeSession,
      updateSettings,
      refreshAuthStatus,
      signIn,
      signUp,
      continueAsGuest,
      signOut,
      refreshBackendHealth,
      setResumeFile,
      setJdMode,
      setJdText,
      setJdFile,
      setAiProcessingConsent,
      resetDraft,
      recordAnalysisSuccess,
      saveActiveSessionToHistory,
      getResultById,
      removeHistoryItem,
      clearAllHistory,
    }),
    [
      isHydrated,
      settings,
      activeBackendUrl,
      hasApiKey,
      authStrategy,
      authUser,
      backendStatus,
      lastHealthCheckMessage,
      history,
      draft,
      activeSession,
      updateSettings,
      refreshAuthStatus,
      signIn,
      signUp,
      continueAsGuest,
      signOut,
      refreshBackendHealth,
      setResumeFile,
      setJdMode,
      setJdText,
      setJdFile,
      setAiProcessingConsent,
      resetDraft,
      recordAnalysisSuccess,
      saveActiveSessionToHistory,
      getResultById,
      removeHistoryItem,
      clearAllHistory,
    ]
  );

  return <AppStateContext.Provider value={value}>{children}</AppStateContext.Provider>;
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used inside AppStateProvider');
  }
  return ctx;
}
