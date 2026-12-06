import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import { ArrowLeft, RefreshCw, Settings, X } from 'lucide-react-native';
import React, { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  Easing,
  FadeIn,
  FadeOut,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import { MotionButton, SurfaceCard } from '@/components/common';
import {
  DocumentScanIllustration,
  NetworkErrorIllustration,
} from '@/components/illustrations';
import { useAppState } from '@/hooks/useAppState';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotionConfig } from '@/hooks/useMotionConfig';
import { analyzeResume, AppApiError } from '@/services/apiClient';
import { useAppTheme } from '@/theme';
import { FontFamilies, Palette, Radii, Spacing } from '@/theme/tokens';
import type { AppApiErrorData } from '@/types/api';

const STATUS_MESSAGES = [
  'Preparing your documents',
  'Analyzing job requirements',
  'Evaluating resume evidence',
  'Preparing recommendations',
];

export default function ProcessingScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const {
    activeBackendUrl,
    draft,
    recordAnalysisSuccess,
    refreshAuthStatus,
    continueAsGuest,
    signOut,
  } = useAppState();
  const { notifySuccess, notifyError, selection } = useHaptics();
  const { shouldReduceMotion } = useMotionConfig();

  const [messageIndex, setMessageIndex] = useState(0);
  const [errorState, setErrorState] = useState<AppApiErrorData | null>(null);
  const [runCounter, setRunCounter] = useState(0);

  const abortControllerRef = useRef<AbortController | null>(null);
  const shimmerX = useSharedValue(-120);

  const missingInputError: AppApiErrorData | null =
    !draft.resumeFile || !draft.aiProcessingConsent
      ? {
          code: 'BAD_REQUEST',
          title: 'Missing Required Input',
          message:
            'Please select a resume and accept AI processing consent before continuing.',
          retryable: false,
        }
      : null;

  const activeError = errorState || missingInputError;

  useEffect(() => {
    if (shouldReduceMotion || activeError) return;
    shimmerX.value = withRepeat(
      withSequence(
        withTiming(240, { duration: 1350, easing: Easing.inOut(Easing.ease) }),
        withTiming(-120, { duration: 0 })
      ),
      -1,
      false
    );
  }, [shouldReduceMotion, activeError, shimmerX]);

  useEffect(() => {
    if (activeError) return;
    const interval = setInterval(() => {
      setMessageIndex((prev) => (prev + 1) % STATUS_MESSAGES.length);
    }, 2600);
    return () => clearInterval(interval);
  }, [activeError]);

  useEffect(() => {
    if (!draft.resumeFile || !draft.aiProcessingConsent) {
      return;
    }

    const controller = new AbortController();
    abortControllerRef.current = controller;

    analyzeResume({
      baseUrl: activeBackendUrl,
      resumeFile: draft.resumeFile,
      jobDescriptionText: draft.jdMode === 'text' ? draft.jdText : undefined,
      jdFile: draft.jdMode === 'file' ? draft.jdFile : null,
      consent: draft.aiProcessingConsent,
      signal: controller.signal,
    })
      .then(async (response) => {
        const session = await recordAnalysisSuccess(response);
        await refreshAuthStatus().catch(() => {});
        notifySuccess();
        router.replace(`/results/${session.id}`);
      })
      .catch((err) => {
        if (err instanceof AppApiError) {
          if (err.data.code === 'CANCELLED') {
            return;
          }
          notifyError();
          setErrorState(err.data);
        } else {
          notifyError();
          setErrorState({
            code: 'UNKNOWN',
            title: 'Analysis Failed',
            message:
              err instanceof Error
                ? err.message
                : 'An unexpected error occurred while processing your documents.',
            retryable: true,
          });
        }
      });

    return () => {
      controller.abort();
    };
  }, [
    activeBackendUrl,
    draft,
    recordAnalysisSuccess,
    refreshAuthStatus,
    notifySuccess,
    notifyError,
    router,
    runCounter,
  ]);

  const handleCancel = () => {
    selection();
    abortControllerRef.current?.abort();
    router.back();
  };

  const handleManualRetry = () => {
    selection();
    setErrorState(null);
    setMessageIndex(0);
    setRunCounter((c) => c + 1);
  };

  const barStyle = useAnimatedStyle(() => ({
    transform: [{ translateX: shimmerX.value }],
  }));

  if (activeError) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.errorContainer}>
          <NetworkErrorIllustration size={160} />

          <SurfaceCard style={styles.errorCard}>
            <Text style={[styles.errorBadge, { color: colors.error }]}>
              {activeError.statusCode ? `HTTP ${activeError.statusCode}` : activeError.code}
            </Text>
            <Text style={[styles.errorTitle, { color: colors.text }]}>
              {activeError.title}
            </Text>
            <Text style={[styles.errorMessage, { color: colors.textSecondary }]}>
              {activeError.message}
            </Text>
            {activeError.detail ? (
              <Text style={[styles.errorDetail, { color: colors.textMuted }]}>
                Details: {activeError.detail}
              </Text>
            ) : null}
          </SurfaceCard>

          <View style={styles.errorActions}>
            {activeError.requiresAuthConfig ? (
              <MotionButton
                label="Refresh Guest Session & Retry"
                onPress={async () => {
                  try {
                    await signOut();
                    await continueAsGuest();
                    handleManualRetry();
                  } catch {
                    router.replace('/(tabs)/settings');
                  }
                }}
                icon={<RefreshCw size={18} color="#FFFFFF" />}
              />
            ) : null}

            {activeError.requiresAuthConfig ? (
              <MotionButton
                label="Open Account & Settings"
                variant="secondary"
                onPress={() => router.replace('/(tabs)/settings')}
                icon={<Settings size={18} color={colors.primary} />}
              />
            ) : null}

            {activeError.retryable && !activeError.requiresAuthConfig ? (
              <MotionButton
                label="Try Again"
                variant="primary"
                onPress={handleManualRetry}
                icon={<RefreshCw size={18} color="#FFFFFF" />}
              />
            ) : null}

            <MotionButton
              label="Go Back"
              variant="outline"
              onPress={() => router.back()}
              icon={<ArrowLeft size={18} color={colors.text} />}
            />
          </View>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.processingRoot}>
      <LinearGradient
        colors={['#0F172A', '#1E1B4B', '#0F172A']}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 1 }}
        style={StyleSheet.absoluteFill}
      />

      <View style={styles.topRow}>
        <View style={styles.liveChip}>
          <View style={styles.liveDot} />
          <Text style={styles.liveText}>AI EVALUATION IN PROGRESS</Text>
        </View>

        <Pressable
          onPress={handleCancel}
          accessibilityRole="button"
          accessibilityLabel="Cancel resume analysis"
          style={styles.cancelCircle}
        >
          <X size={20} color="#E2E8F0" />
        </Pressable>
      </View>

      <View style={styles.centerStage}>
        <DocumentScanIllustration size={250} />

        <View style={styles.statusContainer}>
          <Animated.Text
            key={STATUS_MESSAGES[messageIndex]}
            entering={shouldReduceMotion ? undefined : FadeIn.duration(280)}
            exiting={shouldReduceMotion ? undefined : FadeOut.duration(200)}
            style={styles.statusHeadline}
          >
            {STATUS_MESSAGES[messageIndex]}
          </Animated.Text>
          <Text style={styles.statusSub}>
            Extracting requirements and verifying evidence against your resume. No scores are
            fabricated while awaiting the server response.
          </Text>
        </View>

        {/* Indeterminate progress bar */}
        <View style={styles.progressTrack} accessibilityLabel="Analysis in progress">
          <Animated.View style={[styles.progressSlider, barStyle]}>
            <LinearGradient
              colors={['transparent', Palette.primary, '#38BDF8', 'transparent']}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 0 }}
              style={StyleSheet.absoluteFill}
            />
          </Animated.View>
        </View>
      </View>

      <View style={styles.footerActions}>
        <Pressable
          onPress={handleCancel}
          accessibilityRole="button"
          accessibilityLabel="Cancel analysis and go back"
          style={styles.cancelButton}
        >
          <Text style={styles.cancelButtonText}>Cancel Analysis</Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  processingRoot: {
    flex: 1,
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.lg,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  liveChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: 'rgba(108, 77, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(167, 139, 250, 0.35)',
  },
  liveDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#38BDF8',
  },
  liveText: {
    fontFamily: FontFamilies.bodyBold,
    fontSize: 10.5,
    letterSpacing: 1,
    color: '#E9D5FF',
  },
  cancelCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: 'rgba(255, 255, 255, 0.08)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerStage: {
    alignItems: 'center',
    gap: Spacing.xxl,
  },
  statusContainer: {
    alignItems: 'center',
    gap: Spacing.sm,
    paddingHorizontal: Spacing.md,
  },
  statusHeadline: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 22,
    color: '#F8FAFC',
    textAlign: 'center',
  },
  statusSub: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13.5,
    lineHeight: 20,
    color: '#94A3B8',
    textAlign: 'center',
    maxWidth: 320,
  },
  progressTrack: {
    width: 240,
    height: 6,
    borderRadius: Radii.pill,
    backgroundColor: 'rgba(148, 163, 184, 0.2)',
    overflow: 'hidden',
  },
  progressSlider: {
    width: 120,
    height: 6,
    borderRadius: Radii.pill,
  },
  footerActions: {
    alignItems: 'center',
    paddingBottom: Spacing.sm,
  },
  cancelButton: {
    minHeight: 48,
    paddingHorizontal: Spacing.xxl,
    justifyContent: 'center',
    alignItems: 'center',
    borderRadius: Radii.pill,
    borderWidth: 1,
    borderColor: 'rgba(148, 163, 184, 0.3)',
  },
  cancelButtonText: {
    fontFamily: FontFamilies.bodySemiBold,
    color: '#E2E8F0',
    fontSize: 14,
  },
  errorContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: Spacing.xl,
    gap: Spacing.xl,
  },
  errorCard: {
    width: '100%',
  },
  errorBadge: {
    fontFamily: FontFamilies.bodyBold,
    fontSize: 11,
    letterSpacing: 1,
    marginBottom: Spacing.xs,
  },
  errorTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 20,
    marginBottom: Spacing.sm,
  },
  errorMessage: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 14,
    lineHeight: 21,
  },
  errorDetail: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12,
    lineHeight: 17,
    marginTop: Spacing.sm,
  },
  errorActions: {
    width: '100%',
    gap: Spacing.md,
  },
});
