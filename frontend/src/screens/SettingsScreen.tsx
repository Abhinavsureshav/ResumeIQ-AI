import { useRouter } from 'expo-router';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  Info,
  KeyRound,
  LogOut,
  RefreshCw,
  Server,
  Shield,
  Sliders,
  Sparkles,
  Trash2,
  UserCheck,
  WifiOff,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AnimatedSegmentedControl,
  MotionButton,
  SurfaceCard,
} from '@/components/common';
import { LogoMark } from '@/components/illustrations';
import { APP_VERSION, DEFAULT_DEV_BACKEND_URL } from '@/constants/validation';
import { getDetectedExpoHostBackendUrl, useAppState } from '@/hooks/useAppState';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotionConfig } from '@/hooks/useMotionConfig';
import { AppApiError } from '@/services/apiClient';
import { authService } from '@/services/authService';
import { useAppTheme } from '@/theme';
import { FontFamilies, Palette, Radii, Spacing } from '@/theme/tokens';
import type { BackendEnvironment, ThemePreference } from '@/types/settings';
import { isHttpsLanUrl, isLocalhostUrl, maskApiKey } from '@/utils/formatters';
import { normalizeBaseUrl, validateBackendUrl } from '@/utils/validation';

type AuthFormMode = 'login' | 'register';

export default function SettingsScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const {
    settings,
    activeBackendUrl,
    backendStatus,
    lastHealthCheckMessage,
    hasApiKey,
    authStrategy,
    authUser,
    history,
    updateSettings,
    refreshAuthStatus,
    signIn,
    signUp,
    continueAsGuest,
    signOut,
    refreshBackendHealth,
    clearAllHistory,
  } = useAppState();
  const { selection, notifySuccess, notifyError } = useHaptics();
  const { systemReducedMotion } = useMotionConfig();

  const [urlInput, setUrlInput] = useState(activeBackendUrl);
  const [urlError, setUrlError] = useState<string | null>(null);

  const [authFormMode, setAuthFormMode] = useState<AuthFormMode>('login');
  const [authName, setAuthName] = useState('');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [showDevOptions, setShowDevOptions] = useState(false);
  const [apiKeyInput, setApiKeyInput] = useState('');
  const [maskedKey, setMaskedKey] = useState('Not configured');
  const [showKeyInput, setShowKeyInput] = useState(false);

  useEffect(() => {
    let mounted = true;
    authService.getStoredApiKey().then((val) => {
      if (mounted) {
        setMaskedKey(val ? maskApiKey(val) : 'Not configured');
      }
    });
    return () => {
      mounted = false;
    };
  }, [hasApiKey]);

  const handleAuthSubmit = async () => {
    if (authBusy) return;
    setAuthError(null);
    setAuthBusy(true);
    try {
      if (authFormMode === 'register') {
        const user = await signUp(authName.trim(), authEmail.trim(), authPassword);
        notifySuccess();
        setAuthName('');
        setAuthEmail('');
        setAuthPassword('');
        Alert.alert('Welcome to ResumeIQ AI', `Signed in as ${user.name}.`);
      } else {
        const user = await signIn(authEmail.trim(), authPassword);
        notifySuccess();
        setAuthEmail('');
        setAuthPassword('');
        Alert.alert('Signed In', `Welcome back, ${user.name}.`);
      }
    } catch (error) {
      notifyError();
      setAuthError(
        error instanceof AppApiError
          ? error.data.message
          : error instanceof Error
            ? error.message
            : 'Authentication failed.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleGuestSession = async () => {
    if (authBusy) return;
    setAuthError(null);
    setAuthBusy(true);
    try {
      await continueAsGuest();
      notifySuccess();
    } catch (error) {
      notifyError();
      setAuthError(
        error instanceof AppApiError
          ? error.data.message
          : error instanceof Error
            ? error.message
            : 'Unable to start guest session.'
      );
    } finally {
      setAuthBusy(false);
    }
  };

  const handleSignOut = async () => {
    selection();
    await signOut();
    notifySuccess();
    router.replace('/login');
  };

  const applyPresetUrl = async (presetUrl: string) => {
    selection();
    setUrlInput(presetUrl);
    setUrlError(null);
    if (settings.backendEnvironment === 'production') {
      await updateSettings({ prodBackendUrl: presetUrl });
    } else {
      await updateSettings({ devBackendUrl: presetUrl });
    }
  };

  const handleSaveBackendUrl = async () => {
    const check = validateBackendUrl(urlInput);
    if (!check.valid) {
      notifyError();
      setUrlError(check.error || 'Invalid URL');
      return;
    }

    setUrlError(null);
    const normalized = normalizeBaseUrl(urlInput);
    if (settings.backendEnvironment === 'production') {
      await updateSettings({ prodBackendUrl: normalized });
    } else {
      await updateSettings({ devBackendUrl: normalized });
    }
    notifySuccess();
  };

  const handleTestConnection = async () => {
    const check = validateBackendUrl(urlInput);
    if (!check.valid) {
      notifyError();
      setUrlError(check.error || 'Invalid URL');
      return;
    }
    const normalized = normalizeBaseUrl(urlInput);
    if (normalized !== activeBackendUrl) {
      if (settings.backendEnvironment === 'production') {
        await updateSettings({ prodBackendUrl: normalized });
      } else {
        await updateSettings({ devBackendUrl: normalized });
      }
    }
    const ok = await refreshBackendHealth(normalized);
    if (ok) notifySuccess();
    else notifyError();
  };

  const detectedExpoHostUrl = getDetectedExpoHostBackendUrl();

  const handleSaveApiKey = async () => {
    const trimmed = apiKeyInput.trim();
    if (!trimmed) {
      notifyError();
      Alert.alert('Invalid Key', 'Please enter a non-empty developer API key.');
      return;
    }
    await authService.setApiKey(trimmed);
    setApiKeyInput('');
    await refreshAuthStatus();
    notifySuccess();
    Alert.alert('Saved Securely', 'Your X-API-Key has been saved to Expo SecureStore.');
  };

  const handleClearApiKey = () => {
    selection();
    Alert.alert(
      'Remove API Key',
      'Clear the stored X-API-Key from SecureStore?',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: async () => {
            await authService.clearCredentials();
            await refreshAuthStatus();
            notifySuccess();
          },
        },
      ]
    );
  };

  const handleClearHistory = () => {
    selection();
    Alert.alert(
      'Clear Analysis History',
      `Remove all ${history.length} saved analysis summaries from local storage?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear History',
          style: 'destructive',
          onPress: async () => {
            await clearAllHistory();
            notifySuccess();
          },
        },
      ]
    );
  };

  const statusColor =
    backendStatus === 'connected'
      ? colors.success
      : backendStatus === 'checking'
        ? colors.warning
        : colors.error;

  const isNamedUser = authStrategy === 'bearer_token' && authUser?.role === 'user';
  const isGuestSession = authStrategy === 'bearer_token' && authUser?.role === 'guest';

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 112 + insets.bottom },
        ]}
      >
        <View style={styles.headerBlock}>
          <Text style={[styles.title, { color: colors.text }]}>Settings</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Account, appearance, backend connection, and privacy controls
          </Text>
        </View>

        {/* Account & Session */}
        <SurfaceCard>
          <View style={styles.sectionTitleRow}>
            <UserCheck size={17} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Account &amp; Session
            </Text>
          </View>

          <View style={[styles.keyStatusBox, { backgroundColor: colors.surfaceElevated }]}>
            <Text style={[styles.keyStatusLabel, { color: colors.textMuted }]}>
              SESSION STATUS
            </Text>
            <Text style={[styles.keyStatusValue, { color: colors.text }]}>
              {isNamedUser
                ? `${authUser?.name} (${authUser?.email})`
                : isGuestSession
                  ? 'Guest Session Active (24h)'
                  : authStrategy === 'api_key'
                    ? 'Developer X-API-Key Active'
                    : 'Automatic Guest Access (Ready to analyze)'}
            </Text>
          </View>

          {isNamedUser ? (
            <MotionButton
              label="Sign Out"
              variant="outline"
              onPress={handleSignOut}
              icon={<LogOut size={16} color={colors.text} />}
            />
          ) : (
            <View style={styles.authFormStack}>
              <Text style={[styles.helperBody, { color: colors.textSecondary, marginBottom: 4 }]}>
                You can analyze resumes immediately as a guest, or sign in / create a free account
                to personalize your session.
              </Text>

              <AnimatedSegmentedControl<AuthFormMode>
                options={[
                  { value: 'login', label: 'Sign In' },
                  { value: 'register', label: 'Create Account' },
                ]}
                selectedValue={authFormMode}
                onChange={(mode) => {
                  setAuthError(null);
                  setAuthFormMode(mode);
                }}
              />

              {authFormMode === 'register' ? (
                <TextInput
                  value={authName}
                  onChangeText={setAuthName}
                  placeholder="Full name"
                  placeholderTextColor={colors.textMuted}
                  accessibilityLabel="Full name input"
                  style={[
                    styles.textInput,
                    {
                      color: colors.text,
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.cardBorder,
                    },
                  ]}
                />
              ) : null}

              <TextInput
                value={authEmail}
                onChangeText={setAuthEmail}
                autoCapitalize="none"
                autoCorrect={false}
                keyboardType="email-address"
                placeholder="Email address"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Email address input"
                style={[
                  styles.textInput,
                  {
                    color: colors.text,
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.cardBorder,
                  },
                ]}
              />

              <TextInput
                value={authPassword}
                onChangeText={setAuthPassword}
                secureTextEntry
                autoCapitalize="none"
                placeholder="Password (min 6 characters)"
                placeholderTextColor={colors.textMuted}
                accessibilityLabel="Password input"
                style={[
                  styles.textInput,
                  {
                    color: colors.text,
                    backgroundColor: colors.surfaceElevated,
                    borderColor: colors.cardBorder,
                  },
                ]}
              />

              {authError ? (
                <Text style={[styles.errorText, { color: colors.error }]}>{authError}</Text>
              ) : null}

              <View style={styles.btnPair}>
                <View style={styles.flexItem}>
                  <MotionButton
                    label={authFormMode === 'register' ? 'Create Account' : 'Sign In'}
                    onPress={handleAuthSubmit}
                    loading={authBusy}
                    disabled={
                      !authEmail.trim() ||
                      authPassword.length < 6 ||
                      (authFormMode === 'register' && authName.trim().length < 2)
                    }
                  />
                </View>
                {!isGuestSession ? (
                  <View style={styles.flexItem}>
                    <MotionButton
                      label="Guest Session"
                      variant="secondary"
                      onPress={handleGuestSession}
                      loading={authBusy}
                    />
                  </View>
                ) : null}
              </View>
            </View>
          )}
        </SurfaceCard>

        {/* Appearance */}
        <SurfaceCard>
          <View style={styles.sectionTitleRow}>
            <Sliders size={17} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>Appearance</Text>
          </View>

          <AnimatedSegmentedControl<ThemePreference>
            options={[
              { value: 'system', label: 'System' },
              { value: 'light', label: 'Light' },
              { value: 'dark', label: 'Dark' },
            ]}
            selectedValue={settings.theme}
            onChange={(theme) => updateSettings({ theme })}
          />

          <View style={[styles.toggleRow, { borderTopColor: colors.divider }]}>
            <View style={styles.toggleCopy}>
              <Text style={[styles.toggleLabel, { color: colors.text }]}>
                Animations &amp; Motion
              </Text>
              <Text style={[styles.toggleSub, { color: colors.textSecondary }]}>
                {systemReducedMotion
                  ? 'Device reduced-motion is active and respected automatically.'
                  : 'Smooth transitions, floating visuals, and gauges.'}
              </Text>
            </View>
            <Switch
              value={settings.animationsEnabled && !systemReducedMotion}
              disabled={systemReducedMotion}
              onValueChange={(val) => {
                selection();
                updateSettings({ animationsEnabled: val });
              }}
              trackColor={{ false: colors.surfaceElevated, true: colors.primary }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle interface animations"
            />
          </View>

          <View style={[styles.toggleRow, { borderTopColor: colors.divider }]}>
            <View style={styles.toggleCopy}>
              <Text style={[styles.toggleLabel, { color: colors.text }]}>
                Haptic Feedback
              </Text>
              <Text style={[styles.toggleSub, { color: colors.textSecondary }]}>
                Subtle tactile feedback on selections and completions.
              </Text>
            </View>
            <Switch
              value={settings.hapticsEnabled}
              onValueChange={(val) => {
                updateSettings({ hapticsEnabled: val });
              }}
              trackColor={{ false: colors.surfaceElevated, true: colors.primary }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle haptic feedback"
            />
          </View>
        </SurfaceCard>

        {/* Backend Server Configuration */}
        <SurfaceCard>
          <View style={styles.sectionTitleRow}>
            <Server size={17} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Backend Connection
            </Text>
          </View>

          <AnimatedSegmentedControl<BackendEnvironment>
            options={[
              { value: 'development', label: 'Development (LAN)' },
              { value: 'production', label: 'Production' },
            ]}
            selectedValue={settings.backendEnvironment}
            onChange={(backendEnvironment) => {
              updateSettings({ backendEnvironment });
              setUrlInput(
                backendEnvironment === 'production'
                  ? settings.prodBackendUrl
                  : settings.devBackendUrl
              );
              setUrlError(null);
            }}
          />

          <View style={styles.inputGroup}>
            <Text style={[styles.inputLabel, { color: colors.textSecondary }]}>
              {settings.backendEnvironment === 'development'
                ? 'Development Server URL (use LAN IP for physical Android devices)'
                : 'Production Server URL'}
            </Text>
            <TextInput
              value={urlInput}
              onChangeText={(val) => {
                setUrlInput(val);
                if (urlError) setUrlError(null);
              }}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              placeholder={DEFAULT_DEV_BACKEND_URL}
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Backend server URL input"
              style={[
                styles.textInput,
                {
                  color: colors.text,
                  backgroundColor: colors.surfaceElevated,
                  borderColor: urlError ? colors.error : colors.cardBorder,
                },
              ]}
            />
            {urlError ? (
              <Text style={[styles.errorText, { color: colors.error }]}>{urlError}</Text>
            ) : null}

            {isLocalhostUrl(urlInput) ? (
              <Text style={[styles.warningHint, { color: colors.warning }]}>
                Tip: localhost points to the Android device itself. For physical Android testing,
                use your computer&apos;s local Wi-Fi IP or `adb reverse`.
              </Text>
            ) : null}

            {isHttpsLanUrl(urlInput) ? (
              <Text style={[styles.warningHint, { color: colors.warning }]}>
                Tip: Local uvicorn runs plain HTTP without TLS. Use http:// (not https://) for
                local LAN testing.
              </Text>
            ) : null}

            {settings.backendEnvironment === 'development' ? (
              <View style={styles.presetChipsRow}>
                {detectedExpoHostUrl ? (
                  <Pressable
                    onPress={() => applyPresetUrl(detectedExpoHostUrl)}
                    style={[styles.detectHostBtn, { backgroundColor: colors.primarySoft }]}
                  >
                    <Text style={[styles.detectHostText, { color: colors.primary }]}>
                      Expo Host
                    </Text>
                  </Pressable>
                ) : null}
                <Pressable
                  onPress={() => applyPresetUrl(DEFAULT_DEV_BACKEND_URL)}
                  style={[styles.detectHostBtn, { backgroundColor: colors.surfaceElevated }]}
                >
                  <Text style={[styles.detectHostText, { color: colors.textSecondary }]}>
                    LAN Default
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => applyPresetUrl('http://127.0.0.1:8000')}
                  style={[styles.detectHostBtn, { backgroundColor: colors.surfaceElevated }]}
                >
                  <Text style={[styles.detectHostText, { color: colors.textSecondary }]}>
                    USB (127.0.0.1)
                  </Text>
                </Pressable>
                <Pressable
                  onPress={() => applyPresetUrl('http://10.0.2.2:8000')}
                  style={[styles.detectHostBtn, { backgroundColor: colors.surfaceElevated }]}
                >
                  <Text style={[styles.detectHostText, { color: colors.textSecondary }]}>
                    Emulator
                  </Text>
                </Pressable>
              </View>
            ) : null}
          </View>

          <View style={styles.btnPair}>
            <View style={styles.flexItem}>
              <MotionButton
                label="Save URL"
                variant="secondary"
                onPress={handleSaveBackendUrl}
              />
            </View>
            <View style={styles.flexItem}>
              <MotionButton
                label={backendStatus === 'checking' ? 'Checking...' : 'Test /health'}
                onPress={handleTestConnection}
                loading={backendStatus === 'checking'}
                icon={<RefreshCw size={16} color="#FFFFFF" />}
              />
            </View>
          </View>

          <View style={[styles.statusBanner, { backgroundColor: colors.surfaceElevated }]}>
            {backendStatus === 'connected' ? (
              <CheckCircle2 size={16} color={statusColor} />
            ) : (
              <WifiOff size={16} color={statusColor} />
            )}
            <Text style={[styles.statusText, { color: colors.textSecondary }]}>
              {lastHealthCheckMessage || 'Connection not tested yet.'}
            </Text>
          </View>
        </SurfaceCard>

        {/* Privacy & Data Management */}
        <SurfaceCard>
          <View style={styles.sectionTitleRow}>
            <Shield size={17} color={colors.primary} />
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Privacy &amp; Data
            </Text>
          </View>

          <Text style={[styles.helperBody, { color: colors.textSecondary }]}>
            • Explicit consent is required before sending resume or job description content to the
            AI service.{'\n'}
            • Email addresses, phone numbers, and profile links are redacted server-side prior to AI
            evaluation.{'\n'}
            • Local history only stores structured analysis summaries when you opt in — never raw
            resume files or extracted text.
          </Text>

          <View style={[styles.toggleRow, { borderTopColor: colors.divider }]}>
            <View style={styles.toggleCopy}>
              <Text style={[styles.toggleLabel, { color: colors.text }]}>
                Save Analysis History
              </Text>
              <Text style={[styles.toggleSub, { color: colors.textSecondary }]}>
                Automatically keep structured match reports on this device.
              </Text>
            </View>
            <Switch
              value={settings.saveHistoryConsent}
              onValueChange={(val) => {
                selection();
                updateSettings({ saveHistoryConsent: val });
              }}
              trackColor={{ false: colors.surfaceElevated, true: colors.primary }}
              thumbColor="#FFFFFF"
              accessibilityLabel="Toggle saving analysis history"
            />
          </View>

          <MotionButton
            label={`Clear Analysis History (${history.length})`}
            variant="danger"
            disabled={history.length === 0}
            onPress={handleClearHistory}
            icon={<Trash2 size={17} color="#FFFFFF" />}
          />
        </SurfaceCard>

        {/* Optional Developer X-API-Key Override */}
        <SurfaceCard>
          <Pressable
            onPress={() => {
              selection();
              setShowDevOptions((v) => !v);
            }}
            accessibilityRole="button"
            accessibilityState={{ expanded: showDevOptions }}
            style={styles.devHeaderRow}
          >
            <View style={styles.devHeaderLeft}>
              <KeyRound size={17} color={colors.textSecondary} />
              <Text style={[styles.devHeaderTitle, { color: colors.text }]}>
                Developer Options (X-API-Key)
              </Text>
            </View>
            {showDevOptions ? (
              <ChevronUp size={18} color={colors.textMuted} />
            ) : (
              <ChevronDown size={18} color={colors.textMuted} />
            )}
          </Pressable>

          {showDevOptions ? (
            <View style={styles.devBody}>
              <Text style={[styles.helperBody, { color: colors.textSecondary }]}>
                Optional override for private developer testing. Regular users authenticate
                automatically via Guest or Account sessions without needing an API key.
              </Text>

              <View style={[styles.keyStatusBox, { backgroundColor: colors.surfaceElevated }]}>
                <Text style={[styles.keyStatusLabel, { color: colors.textMuted }]}>
                  STORED DEVELOPER KEY
                </Text>
                <Text style={[styles.keyStatusValue, { color: colors.text }]}>
                  {maskedKey}
                </Text>
              </View>

              <View style={styles.keyInputRow}>
                <TextInput
                  value={apiKeyInput}
                  onChangeText={setApiKeyInput}
                  secureTextEntry={!showKeyInput}
                  autoCapitalize="none"
                  autoCorrect={false}
                  placeholder="Optional X-API-Key"
                  placeholderTextColor={colors.textMuted}
                  accessibilityLabel="Developer X-API-Key input"
                  style={[
                    styles.textInput,
                    styles.flexItem,
                    {
                      color: colors.text,
                      backgroundColor: colors.surfaceElevated,
                      borderColor: colors.cardBorder,
                    },
                  ]}
                />
                <Pressable
                  onPress={() => {
                    selection();
                    setShowKeyInput((v) => !v);
                  }}
                  accessibilityRole="button"
                  accessibilityLabel={showKeyInput ? 'Hide API key' : 'Show API key'}
                  style={[
                    styles.eyeBtn,
                    { backgroundColor: colors.surfaceElevated, borderColor: colors.cardBorder },
                  ]}
                >
                  {showKeyInput ? (
                    <EyeOff size={18} color={colors.textSecondary} />
                  ) : (
                    <Eye size={18} color={colors.textSecondary} />
                  )}
                </Pressable>
              </View>

              <View style={styles.btnPair}>
                <View style={styles.flexItem}>
                  <MotionButton
                    label="Save Key"
                    onPress={handleSaveApiKey}
                    disabled={!apiKeyInput.trim()}
                  />
                </View>
                {hasApiKey ? (
                  <View style={styles.flexItem}>
                    <MotionButton
                      label="Clear Key"
                      variant="outline"
                      onPress={handleClearApiKey}
                    />
                  </View>
                ) : null}
              </View>
            </View>
          ) : null}
        </SurfaceCard>

        {/* About ResumeIQ AI */}
        <SurfaceCard>
          <View style={styles.aboutRow}>
            <LogoMark size={48} />
            <View style={styles.aboutCopy}>
              <View style={styles.aboutTitleRow}>
                <Text style={[styles.aboutTitle, { color: colors.text }]}>ResumeIQ AI</Text>
                <View style={[styles.versionPill, { backgroundColor: colors.primarySoft }]}>
                  <Text style={[styles.versionText, { color: colors.primary }]}>
                    v{APP_VERSION}
                  </Text>
                </View>
              </View>
              <Text style={[styles.aboutTagline, { color: Palette.secondary }]}>
                Your Career. Intelligently Optimized.
              </Text>
            </View>
          </View>

          <View style={[styles.aboutDivider, { backgroundColor: colors.divider }]} />

          <View style={styles.aboutNoteRow}>
            <Info size={15} color={colors.textMuted} style={{ marginTop: 2 }} />
            <Text style={[styles.aboutDesc, { color: colors.textSecondary }]}>
              Scores are AI-assisted estimates grounded in verified resume evidence and weighted
              requirement matching — not official employer ATS scores.
            </Text>
          </View>

          <Pressable
            onPress={() => {
              selection();
              updateSettings({ onboardingCompleted: false });
              Alert.alert(
                'Onboarding Reset',
                'You can view the onboarding walkthrough again on next launch.'
              );
            }}
            accessibilityRole="button"
            accessibilityLabel="Replay onboarding walkthrough"
            style={[styles.replayBtn, { backgroundColor: colors.surfaceElevated }]}
          >
            <Sparkles size={15} color={colors.primary} />
            <Text style={[styles.replayText, { color: colors.primary }]}>
              Replay Onboarding Intro on Next Launch
            </Text>
          </Pressable>
        </SurfaceCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.md,
    gap: Spacing.lg,
  },
  headerBlock: {
    gap: 2,
  },
  title: {
    fontFamily: FontFamilies.headingExtraBold,
    fontSize: 25,
  },
  subtitle: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13.5,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.md,
  },
  sectionTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 16.5,
  },
  authFormStack: {
    gap: Spacing.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    borderTopWidth: 1,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
  },
  toggleCopy: {
    flex: 1,
    gap: 2,
  },
  toggleLabel: {
    fontFamily: FontFamilies.headingSemiBold,
    fontSize: 14.5,
  },
  toggleSub: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12,
    lineHeight: 17,
  },
  inputGroup: {
    marginTop: Spacing.md,
    gap: Spacing.xs,
  },
  inputLabel: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12.5,
  },
  textInput: {
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    minHeight: 48,
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 14,
  },
  errorText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12,
  },
  warningHint: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12,
    lineHeight: 17,
    marginTop: 2,
  },
  presetChipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    marginTop: 6,
  },
  detectHostBtn: {
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  detectHostText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 11.5,
  },
  btnPair: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.md,
  },
  flexItem: {
    flex: 1,
  },
  statusBanner: {
    marginTop: Spacing.md,
    borderRadius: Radii.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  statusText: {
    flex: 1,
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12.5,
  },
  helperBody: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13,
    lineHeight: 19.5,
    marginBottom: Spacing.md,
  },
  keyStatusBox: {
    borderRadius: Radii.md,
    padding: Spacing.md,
    marginBottom: Spacing.md,
    gap: 2,
  },
  keyStatusLabel: {
    fontFamily: FontFamilies.bodyBold,
    fontSize: 10.5,
    letterSpacing: 0.8,
  },
  keyStatusValue: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 14,
  },
  keyInputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  eyeBtn: {
    width: 48,
    height: 48,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  devHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    minHeight: 36,
  },
  devHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  devHeaderTitle: {
    fontFamily: FontFamilies.headingSemiBold,
    fontSize: 14.5,
  },
  devBody: {
    marginTop: Spacing.md,
  },
  aboutRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  aboutCopy: {
    flex: 1,
    gap: 2,
  },
  aboutTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  aboutTitle: {
    fontFamily: FontFamilies.headingExtraBold,
    fontSize: 18,
  },
  versionPill: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: Radii.pill,
  },
  versionText: {
    fontFamily: FontFamilies.bodyBold,
    fontSize: 11,
  },
  aboutTagline: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12.5,
  },
  aboutDivider: {
    height: 1,
    marginVertical: Spacing.md,
  },
  aboutNoteRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 8,
    marginBottom: Spacing.md,
  },
  aboutDesc: {
    flex: 1,
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12.5,
    lineHeight: 18.5,
  },
  replayBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderRadius: Radii.md,
    minHeight: 44,
  },
  replayText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 13,
  },
});
