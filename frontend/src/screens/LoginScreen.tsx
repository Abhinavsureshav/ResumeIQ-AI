import { BlurView } from 'expo-blur';
import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  CheckCircle2,
  Eye,
  EyeOff,
  Lock,
  Mail,
  Server,
  Sparkles,
  User,
  WifiOff,
} from 'lucide-react-native';
import React, { useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, {
  Easing,
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LogoMark } from '@/components/illustrations';
import { DEFAULT_PROD_BACKEND_URL } from '@/constants/validation';
import { useAppState } from '@/hooks/useAppState';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotionConfig } from '@/hooks/useMotionConfig';
import { AppApiError } from '@/services/apiClient';
import { useAppTheme } from '@/theme';
import { FontFamilies, Radii, Spacing } from '@/theme/tokens';
import { normalizeBaseUrl, validateBackendUrl } from '@/utils/validation';

type LoginMode = 'login' | 'register';

const SKY = {
  primary: '#0284C7',
  accent: '#38BDF8',
  ice: '#E0F2FE',
  slateText: '#0F172A',
  slateMuted: '#64748B',
  slateLight: '#94A3B8',
} as const;

export default function LoginScreen() {
  const router = useRouter();
  const { isDark } = useAppTheme();
  const {
    activeBackendUrl,
    backendStatus,
    settings,
    signIn,
    signUp,
    continueAsGuest,
    updateSettings,
    refreshBackendHealth,
  } = useAppState();
  const { selection, notifySuccess, notifyError } = useHaptics();
  const { shouldReduceMotion } = useMotionConfig();

  const [mode, setMode] = useState<LoginMode>('login');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [busyAction, setBusyAction] = useState<'auth' | 'guest' | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const [showServerConfig, setShowServerConfig] = useState(false);
  const [serverUrlInput, setServerUrlInput] = useState(activeBackendUrl);
  const [serverUrlError, setServerUrlError] = useState<string | null>(null);

  const orb1Y = useSharedValue(0);
  const orb2Y = useSharedValue(0);

  useEffect(() => {
    if (shouldReduceMotion) {
      orb1Y.value = 0;
      orb2Y.value = 0;
      return;
    }
    orb1Y.value = withRepeat(
      withSequence(
        withTiming(-14, { duration: 3200, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 3200, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
    orb2Y.value = withRepeat(
      withSequence(
        withTiming(12, { duration: 3800, easing: Easing.inOut(Easing.sin) }),
        withTiming(0, { duration: 3800, easing: Easing.inOut(Easing.sin) })
      ),
      -1,
      false
    );
  }, [shouldReduceMotion, orb1Y, orb2Y]);

  const orb1Style = useAnimatedStyle(() => ({
    transform: [{ translateY: orb1Y.value }],
  }));

  const orb2Style = useAnimatedStyle(() => ({
    transform: [{ translateY: orb2Y.value }],
  }));

  const bgGradient: [string, string, string] = isDark
    ? ['#0B1324', '#0F172A', '#17253B']
    : ['#F8FAFC', '#E0F2FE', '#E2E8F0'];

  const textPrimary = isDark ? '#F8FAFC' : '#0F172A';
  const textSecondary = isDark ? '#CBD5E1' : '#475569';
  const textMuted = isDark ? '#94A3B8' : '#64748B';
  const glassFill = isDark ? 'rgba(30, 41, 59, 0.56)' : 'rgba(255, 255, 255, 0.62)';
  const glassBorder = isDark ? 'rgba(186, 230, 253, 0.22)' : 'rgba(255, 255, 255, 0.85)';
  const inputBg = isDark ? 'rgba(15, 23, 42, 0.52)' : 'rgba(241, 245, 249, 0.78)';
  const inputBorder = isDark ? 'rgba(148, 163, 184, 0.24)' : 'rgba(148, 163, 184, 0.28)';

  const isSubmitValid =
    email.trim().length > 0 &&
    password.length >= 6 &&
    (mode === 'login' || name.trim().length >= 2);

  const handleSubmit = async () => {
    if (busyAction || !isSubmitValid) return;
    setErrorMessage(null);
    setBusyAction('auth');
    try {
      if (mode === 'register') {
        await signUp(name.trim(), email.trim(), password);
      } else {
        await signIn(email.trim(), password);
      }
      notifySuccess();
      router.replace('/(tabs)');
    } catch (error) {
      notifyError();
      setErrorMessage(
        error instanceof AppApiError
          ? error.data.message
          : error instanceof Error
            ? error.message
            : 'Unable to authenticate right now.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleGuestContinue = async () => {
    if (busyAction) return;
    setErrorMessage(null);
    setBusyAction('guest');
    try {
      await continueAsGuest();
      notifySuccess();
      router.replace('/(tabs)');
    } catch (error) {
      notifyError();
      setErrorMessage(
        error instanceof AppApiError
          ? error.data.message
          : error instanceof Error
            ? error.message
            : 'Unable to start guest session.'
      );
    } finally {
      setBusyAction(null);
    }
  };

  const handleSaveAndTestServer = async () => {
    const check = validateBackendUrl(serverUrlInput);
    if (!check.valid) {
      notifyError();
      setServerUrlError(check.error || 'Invalid URL');
      return;
    }
    setServerUrlError(null);
    const normalized = normalizeBaseUrl(serverUrlInput);
    if (settings.backendEnvironment === 'production') {
      await updateSettings({ prodBackendUrl: normalized });
    } else {
      await updateSettings({ devBackendUrl: normalized });
    }
    const ok = await refreshBackendHealth(normalized);
    if (ok) notifySuccess();
    else notifyError();
  };

  const glassContainerContent = (
    <View style={styles.cardInner}>
      {/* Minimal Segmented Mode Switch */}
      <View
        style={[
          styles.modeTrack,
          {
            backgroundColor: inputBg,
            borderColor: inputBorder,
          },
        ]}
      >
        {(['login', 'register'] as LoginMode[]).map((item) => {
          const active = mode === item;
          return (
            <Pressable
              key={item}
              onPress={() => {
                if (!active) {
                  selection();
                  setErrorMessage(null);
                  setMode(item);
                }
              }}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              style={[
                styles.modeSegment,
                active && {
                  backgroundColor: isDark ? 'rgba(56, 189, 248, 0.22)' : '#FFFFFF',
                },
              ]}
            >
              <Text
                style={[
                  styles.modeLabel,
                  {
                    color: active ? textPrimary : textMuted,
                    fontFamily: active ? FontFamilies.bodySemiBold : FontFamilies.bodyMedium,
                  },
                ]}
              >
                {item === 'login' ? 'Sign In' : 'Create Account'}
              </Text>
            </Pressable>
          );
        })}
      </View>

      {/* Inputs */}
      <View style={styles.inputsStack}>
        {mode === 'register' ? (
          <View
            style={[
              styles.inputShell,
              { backgroundColor: inputBg, borderColor: inputBorder },
            ]}
          >
            <User size={17} color={textMuted} />
            <TextInput
              value={name}
              onChangeText={setName}
              placeholder="Full name"
              placeholderTextColor={textMuted}
              accessibilityLabel="Full name"
              style={[styles.inputField, { color: textPrimary }]}
            />
          </View>
        ) : null}

        <View
          style={[
            styles.inputShell,
            { backgroundColor: inputBg, borderColor: inputBorder },
          ]}
        >
          <Mail size={17} color={textMuted} />
          <TextInput
            value={email}
            onChangeText={setEmail}
            autoCapitalize="none"
            autoCorrect={false}
            keyboardType="email-address"
            placeholder="Email address"
            placeholderTextColor={textMuted}
            accessibilityLabel="Email address"
            style={[styles.inputField, { color: textPrimary }]}
          />
        </View>

        <View
          style={[
            styles.inputShell,
            { backgroundColor: inputBg, borderColor: inputBorder },
          ]}
        >
          <Lock size={17} color={textMuted} />
          <TextInput
            value={password}
            onChangeText={setPassword}
            secureTextEntry={!showPassword}
            autoCapitalize="none"
            placeholder="Password (6+ chars)"
            placeholderTextColor={textMuted}
            accessibilityLabel="Password"
            style={[styles.inputField, { color: textPrimary }]}
          />
          <Pressable
            onPress={() => {
              selection();
              setShowPassword((v) => !v);
            }}
            accessibilityRole="button"
            accessibilityLabel={showPassword ? 'Hide password' : 'Show password'}
            hitSlop={8}
          >
            {showPassword ? (
              <EyeOff size={17} color={textMuted} />
            ) : (
              <Eye size={17} color={textMuted} />
            )}
          </Pressable>
        </View>
      </View>

      {errorMessage ? (
        <View style={styles.errorBanner}>
          <Text style={styles.errorText}>{errorMessage}</Text>
        </View>
      ) : null}

      {/* Sky Blue Primary Action */}
      <Pressable
        onPress={handleSubmit}
        disabled={!isSubmitValid || Boolean(busyAction)}
        accessibilityRole="button"
        accessibilityLabel={mode === 'register' ? 'Create account' : 'Sign in'}
        style={({ pressed }) => [
          styles.primaryBtnWrap,
          (!isSubmitValid || Boolean(busyAction)) && styles.disabledBtn,
          pressed && isSubmitValid && !busyAction && { opacity: 0.9 },
        ]}
      >
        <LinearGradient
          colors={[SKY.primary, SKY.accent]}
          start={{ x: 0, y: 0 }}
          end={{ x: 1, y: 1 }}
          style={styles.primaryBtnFill}
        >
          {busyAction === 'auth' ? (
            <ActivityIndicator color="#FFFFFF" size="small" />
          ) : (
            <View style={styles.btnContent}>
              <Text style={styles.primaryBtnText}>
                {mode === 'register' ? 'Create Account' : 'Sign In'}
              </Text>
              <ArrowRight size={17} color="#FFFFFF" />
            </View>
          )}
        </LinearGradient>
      </Pressable>

      {/* Minimal Divider */}
      <View style={styles.dividerRow}>
        <View style={[styles.dividerLine, { backgroundColor: inputBorder }]} />
        <Text style={[styles.dividerText, { color: textMuted }]}>or</Text>
        <View style={[styles.dividerLine, { backgroundColor: inputBorder }]} />
      </View>

      {/* Liquid Glass Guest Button */}
      <Pressable
        onPress={handleGuestContinue}
        disabled={Boolean(busyAction)}
        accessibilityRole="button"
        accessibilityLabel="Continue as Guest"
        style={({ pressed }) => [
          styles.guestBtn,
          {
            backgroundColor: isDark
              ? 'rgba(56, 189, 248, 0.14)'
              : 'rgba(224, 242, 254, 0.85)',
            borderColor: isDark
              ? 'rgba(125, 211, 252, 0.35)'
              : 'rgba(14, 165, 233, 0.25)',
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        {busyAction === 'guest' ? (
          <ActivityIndicator color={SKY.primary} size="small" />
        ) : (
          <View style={styles.btnContent}>
            <Sparkles size={16} color={isDark ? SKY.accent : SKY.primary} />
            <Text
              style={[
                styles.guestBtnText,
                { color: isDark ? SKY.accent : SKY.primary },
              ]}
            >
              Continue as Guest
            </Text>
          </View>
        )}
      </Pressable>
    </View>
  );

  return (
    <View style={styles.root}>
      <LinearGradient
        colors={bgGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      {/* Ambient Liquid Sky-Blue & Cool-Grey Orbs */}
      <Animated.View
        style={[
          styles.orbTopRight,
          {
            backgroundColor: isDark
              ? 'rgba(56, 189, 248, 0.22)'
              : 'rgba(56, 189, 248, 0.32)',
          },
          orb1Style,
        ]}
        pointerEvents="none"
      />
      <Animated.View
        style={[
          styles.orbBottomLeft,
          {
            backgroundColor: isDark
              ? 'rgba(148, 163, 184, 0.14)'
              : 'rgba(148, 163, 184, 0.28)',
          },
          orb2Style,
        ]}
        pointerEvents="none"
      />

      <SafeAreaView style={styles.safeArea}>
        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={styles.scrollContent}
          >
            {/* Minimal Header */}
            <Animated.View
              entering={shouldReduceMotion ? undefined : FadeInDown.duration(360)}
              style={styles.headerBlock}
            >
              <View
                style={[
                  styles.logoGlassBadge,
                  {
                    backgroundColor: glassFill,
                    borderColor: glassBorder,
                  },
                ]}
              >
                <LogoMark size={48} />
              </View>
              <Text style={[styles.brandTitle, { color: textPrimary }]}>
                ResumeIQ AI
              </Text>
              <Text style={[styles.brandSubtitle, { color: textSecondary }]}>
                Minimal career intelligence. Sign in or continue as guest.
              </Text>
            </Animated.View>

            {/* Liquid Glass Auth Card */}
            <Animated.View
              entering={shouldReduceMotion ? undefined : FadeInDown.delay(90).duration(380)}
              style={[
                styles.glassCardOuter,
                {
                  backgroundColor: glassFill,
                  borderColor: glassBorder,
                },
              ]}
            >
              {Platform.OS !== 'web' ? (
                <BlurView
                  intensity={isDark ? 42 : 68}
                  tint={isDark ? 'dark' : 'light'}
                  style={styles.blurFill}
                >
                  {glassContainerContent}
                </BlurView>
              ) : (
                glassContainerContent
              )}
            </Animated.View>

            {/* Discreet Server Connection Pill */}
            <Animated.View
              entering={shouldReduceMotion ? undefined : FadeInDown.delay(160).duration(380)}
              style={styles.serverWrap}
            >
              <Pressable
                onPress={() => {
                  selection();
                  setServerUrlInput(activeBackendUrl);
                  setShowServerConfig((v) => !v);
                }}
                accessibilityRole="button"
                accessibilityLabel="Configure backend server URL"
                style={[
                  styles.serverPill,
                  {
                    backgroundColor: glassFill,
                    borderColor: glassBorder,
                  },
                ]}
              >
                {backendStatus === 'connected' ? (
                  <CheckCircle2 size={13} color="#10B981" />
                ) : (
                  <Server size={13} color={textMuted} />
                )}
                <Text style={[styles.serverPillText, { color: textSecondary }]} numberOfLines={1}>
                  {activeBackendUrl}
                </Text>
              </Pressable>

              {showServerConfig ? (
                <View
                  style={[
                    styles.serverBox,
                    {
                      backgroundColor: glassFill,
                      borderColor: glassBorder,
                    },
                  ]}
                >
                  <TextInput
                    value={serverUrlInput}
                    onChangeText={(val) => {
                      setServerUrlInput(val);
                      if (serverUrlError) setServerUrlError(null);
                    }}
                    autoCapitalize="none"
                    autoCorrect={false}
                    keyboardType="url"
                    placeholder={DEFAULT_PROD_BACKEND_URL}
                    placeholderTextColor={textMuted}
                    style={[
                      styles.serverInput,
                      {
                        color: textPrimary,
                        backgroundColor: inputBg,
                        borderColor: serverUrlError ? '#EF4444' : inputBorder,
                      },
                    ]}
                  />
                  {serverUrlError ? (
                    <Text style={styles.errorText}>{serverUrlError}</Text>
                  ) : null}
                  <View style={styles.serverActions}>
                    <Pressable
                      onPress={handleSaveAndTestServer}
                      style={[styles.serverSaveBtn, { backgroundColor: SKY.primary }]}
                    >
                      <Text style={styles.serverSaveText}>Save &amp; Test</Text>
                    </Pressable>
                    {backendStatus === 'unreachable' ? (
                      <View style={styles.offlineHint}>
                        <WifiOff size={13} color="#EF4444" />
                        <Text style={[styles.offlineText, { color: textMuted }]}>
                          Unreachable
                        </Text>
                      </View>
                    ) : null}
                  </View>
                </View>
              ) : null}
            </Animated.View>
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </View>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  orbTopRight: {
    position: 'absolute',
    top: -60,
    right: -70,
    width: 260,
    height: 260,
    borderRadius: 130,
  },
  orbBottomLeft: {
    position: 'absolute',
    bottom: -70,
    left: -80,
    width: 290,
    height: 290,
    borderRadius: 145,
  },
  scrollContent: {
    flexGrow: 1,
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.xxl,
    gap: Spacing.xl,
  },
  headerBlock: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  logoGlassBadge: {
    width: 78,
    height: 78,
    borderRadius: 24,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
    shadowColor: '#0284C7',
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.14,
    shadowRadius: 20,
    elevation: 4,
  },
  brandTitle: {
    fontFamily: FontFamilies.headingExtraBold,
    fontSize: 28,
    letterSpacing: -0.4,
  },
  brandSubtitle: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13.5,
    textAlign: 'center',
    maxWidth: 290,
    lineHeight: 20,
  },
  glassCardOuter: {
    borderRadius: 28,
    borderWidth: 1.5,
    overflow: 'hidden',
    shadowColor: '#0F172A',
    shadowOffset: { width: 0, height: 16 },
    shadowOpacity: 0.1,
    shadowRadius: 28,
    elevation: 6,
  },
  blurFill: {
    width: '100%',
  },
  cardInner: {
    padding: Spacing.xxl,
    gap: Spacing.lg,
  },
  modeTrack: {
    flexDirection: 'row',
    borderRadius: Radii.md,
    borderWidth: 1,
    padding: 4,
    minHeight: 46,
  },
  modeSegment: {
    flex: 1,
    borderRadius: Radii.sm,
    alignItems: 'center',
    justifyContent: 'center',
  },
  modeLabel: {
    fontSize: 13.5,
  },
  inputsStack: {
    gap: Spacing.md,
  },
  inputShell: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    minHeight: 50,
  },
  inputField: {
    flex: 1,
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 14.5,
    paddingVertical: Spacing.sm,
  },
  errorBanner: {
    backgroundColor: 'rgba(239, 68, 68, 0.12)',
    borderRadius: Radii.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  errorText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12.5,
    color: '#EF4444',
  },
  primaryBtnWrap: {
    borderRadius: Radii.md,
    overflow: 'hidden',
    minHeight: 52,
  },
  primaryBtnFill: {
    minHeight: 52,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xl,
  },
  disabledBtn: {
    opacity: 0.45,
  },
  btnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  primaryBtnText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 15,
    color: '#FFFFFF',
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
  },
  dividerText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12,
  },
  guestBtn: {
    borderRadius: Radii.md,
    borderWidth: 1,
    minHeight: 50,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.lg,
  },
  guestBtnText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 14.5,
  },
  serverWrap: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  serverPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
    maxWidth: '100%',
  },
  serverPillText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12,
  },
  serverBox: {
    width: '100%',
    borderRadius: Radii.lg,
    borderWidth: 1,
    padding: Spacing.md,
    gap: Spacing.sm,
  },
  serverInput: {
    borderRadius: Radii.sm,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    minHeight: 44,
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13.5,
  },
  serverActions: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  serverSaveBtn: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    minHeight: 36,
    justifyContent: 'center',
  },
  serverSaveText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 12.5,
    color: '#FFFFFF',
  },
  offlineHint: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  offlineText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12,
  },
});
