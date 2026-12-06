import { LinearGradient } from 'expo-linear-gradient';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  Clock,
  FileCheck2,
  Lightbulb,
  Settings,
  Sparkles,
  Wifi,
  WifiOff,
} from 'lucide-react-native';
import React, { useEffect } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MotionButton, SurfaceCard } from '@/components/common';
import {
  EmptyHistoryIllustration,
  FloatingResumeIllustration,
  LogoMark,
} from '@/components/illustrations';
import { RESUME_IMPROVEMENT_TIPS } from '@/constants/tips';
import { useAppState } from '@/hooks/useAppState';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotionConfig } from '@/hooks/useMotionConfig';
import { useAppTheme } from '@/theme';
import { FontFamilies, Palette, Radii, Spacing } from '@/theme/tokens';
import { getScoreColor } from '@/utils/analysisHelpers';
import { formatAnalysisDate, getTimeGreeting } from '@/utils/formatters';

export default function HomeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const {
    history,
    activeSession,
    backendStatus,
    refreshBackendHealth,
    authUser,
  } = useAppState();
  const { selection } = useHaptics();
  const { shouldReduceMotion } = useMotionConfig();

  useEffect(() => {
    refreshBackendHealth().catch(() => {});
  }, [refreshBackendHealth]);

  const latestItem = history[0] || null;
  const firstName =
    authUser?.role === 'user' && authUser.name ? authUser.name.split(' ')[0] : '';
  const greeting = firstName ? `${getTimeGreeting()}, ${firstName}` : getTimeGreeting();

  const entering = (delay: number) =>
    shouldReduceMotion ? undefined : FadeInDown.delay(delay).duration(380).springify();

  const statusColor =
    backendStatus === 'connected'
      ? colors.success
      : backendStatus === 'checking'
        ? colors.warning
        : colors.textMuted;

  const statusLabel =
    backendStatus === 'connected'
      ? 'API Online'
      : backendStatus === 'checking'
        ? 'Checking API'
        : 'API Offline';

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 108 + insets.bottom },
        ]}
      >
        {/* Header */}
        <Animated.View entering={entering(0)} style={styles.header}>
          <View style={styles.brandRow}>
            <LogoMark size={40} />
            <View>
              <Text style={[styles.greetingText, { color: colors.textSecondary }]}>
                {greeting}
              </Text>
              <Text style={[styles.brandName, { color: colors.text }]}>ResumeIQ AI</Text>
            </View>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => {
                selection();
                refreshBackendHealth();
              }}
              accessibilityRole="button"
              accessibilityLabel={`Backend status: ${statusLabel}. Tap to refresh`}
              style={[
                styles.statusPill,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.cardBorder,
                },
              ]}
            >
              {backendStatus === 'connected' ? (
                <Wifi size={13} color={statusColor} />
              ) : (
                <WifiOff size={13} color={statusColor} />
              )}
              <Text style={[styles.statusPillText, { color: colors.textSecondary }]}>
                {statusLabel}
              </Text>
            </Pressable>

            <Pressable
              onPress={() => {
                selection();
                router.push('/(tabs)/settings');
              }}
              accessibilityRole="button"
              accessibilityLabel="Open settings"
              style={[
                styles.iconButton,
                {
                  backgroundColor: colors.surface,
                  borderColor: colors.cardBorder,
                },
              ]}
            >
              <Settings size={20} color={colors.text} />
            </Pressable>
          </View>
        </Animated.View>

        {/* Hero Card */}
        <Animated.View entering={entering(80)}>
          <LinearGradient
            colors={['#1E1B4B', '#312E81', '#4C1D95']}
            start={{ x: 0, y: 0 }}
            end={{ x: 1, y: 1 }}
            style={styles.heroCard}
          >
            <View style={styles.heroTopRow}>
              <View style={styles.heroCopy}>
                <View style={styles.heroBadge}>
                  <Sparkles size={12} color="#E9D5FF" />
                  <Text style={styles.heroBadgeText}>CAREER INTELLIGENCE</Text>
                </View>
                <Text style={styles.heroTitle}>
                  Optimize your resume against real job criteria
                </Text>
                <Text style={styles.heroSubtitle}>
                  Evidence-backed matching, structure scoring, and honest skill gap guidance.
                </Text>
              </View>

              <View style={styles.heroIllustration}>
                <FloatingResumeIllustration size={122} />
              </View>
            </View>

            <MotionButton
              label="Analyze Resume"
              onPress={() => router.push('/(tabs)/analyze')}
              icon={<ArrowRight size={18} color="#FFFFFF" />}
              style={styles.heroCta}
              accessibilityLabel="Start new resume analysis"
            />
          </LinearGradient>
        </Animated.View>

        {/* Recent Analysis Summary or Empty State */}
        <Animated.View entering={entering(160)} style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Recent Analysis
            </Text>
            <Pressable
              onPress={() => {
                selection();
                router.push('/(tabs)/history');
              }}
              accessibilityRole="button"
              accessibilityLabel="Open analysis history"
              style={styles.linkBtn}
            >
              <Clock size={14} color={colors.primary} />
              <Text style={[styles.linkText, { color: colors.primary }]}>History</Text>
            </Pressable>
          </View>

          {latestItem || activeSession ? (
            <Pressable
              onPress={() => {
                selection();
                const targetId = latestItem ? latestItem.id : activeSession!.id;
                router.push(`/results/${targetId}`);
              }}
              accessibilityRole="button"
              accessibilityLabel="Open recent analysis results"
            >
              <SurfaceCard>
                {(() => {
                  const title =
                    latestItem?.jobTitle ||
                    activeSession?.result.job_title ||
                    'Target Role Evaluation';
                  const filename =
                    latestItem?.filename || activeSession?.result.filename || 'Resume';
                  const score =
                    latestItem?.atsScore ?? activeSession?.result.ats_score ?? 0;
                  const rating =
                    latestItem?.rating || activeSession?.result.rating || 'Evaluated';
                  const dateIso = latestItem?.createdAt || activeSession!.createdAt;
                  const matched =
                    latestItem?.matchedCount ??
                    activeSession?.result.matched_requirements.length ??
                    0;
                  const total =
                    latestItem?.totalRequirements ??
                    activeSession?.result.total_requirements ??
                    0;
                  const scoreColor = getScoreColor(score);

                  return (
                    <View style={styles.recentRow}>
                      <View style={styles.recentInfo}>
                        <View style={styles.recentMetaRow}>
                          <FileCheck2 size={14} color={colors.primary} />
                          <Text
                            style={[styles.recentFilename, { color: colors.textSecondary }]}
                            numberOfLines={1}
                          >
                            {filename} · {formatAnalysisDate(dateIso)}
                          </Text>
                        </View>
                        <Text style={[styles.recentJobTitle, { color: colors.text }]} numberOfLines={1}>
                          {title}
                        </Text>
                        <Text style={[styles.recentSub, { color: colors.textSecondary }]}>
                          {rating} · {matched} of {total} requirements matched
                        </Text>
                      </View>

                      <View
                        style={[
                          styles.scoreBadge,
                          {
                            borderColor: scoreColor,
                            backgroundColor: colors.surfaceElevated,
                          },
                        ]}
                      >
                        <Text style={[styles.scoreBadgeValue, { color: scoreColor }]}>
                          {Math.round(score)}%
                        </Text>
                        <Text style={[styles.scoreBadgeLabel, { color: colors.textMuted }]}>
                          Est. Match
                        </Text>
                      </View>
                    </View>
                  );
                })()}
              </SurfaceCard>
            </Pressable>
          ) : (
            <SurfaceCard>
              <View style={styles.emptyRecent}>
                <EmptyHistoryIllustration size={110} />
                <View style={styles.emptyCopy}>
                  <Text style={[styles.emptyTitle, { color: colors.text }]}>
                    No analyses recorded yet
                  </Text>
                  <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                    Upload your resume and a target job description to view your estimated match
                    and requirement breakdown.
                  </Text>
                </View>
              </View>
            </SurfaceCard>
          )}
        </Animated.View>

        {/* Resume Improvement Tips */}
        <Animated.View entering={entering(240)} style={styles.sectionBlock}>
          <View style={styles.sectionHeader}>
            <View style={styles.tipsTitleRow}>
              <Lightbulb size={18} color={Palette.primary} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Resume Intelligence Tips
              </Text>
            </View>
          </View>

          <View style={styles.tipsGrid}>
            {RESUME_IMPROVEMENT_TIPS.map((tip, index) => (
              <Animated.View key={tip.id} entering={entering(280 + index * 50)}>
                <SurfaceCard padding={Spacing.lg}>
                  <View style={styles.tipHeader}>
                    <View style={[styles.tipTag, { backgroundColor: colors.primarySoft }]}>
                      <Text style={[styles.tipTagText, { color: colors.primary }]}>
                        {tip.category}
                      </Text>
                    </View>
                  </View>
                  <Text style={[styles.tipTitle, { color: colors.text }]}>{tip.title}</Text>
                  <Text style={[styles.tipDesc, { color: colors.textSecondary }]}>
                    {tip.description}
                  </Text>
                </SurfaceCard>
              </Animated.View>
            ))}
          </View>
        </Animated.View>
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
    gap: Spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  greetingText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12.5,
  },
  brandName: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 19,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 10,
    paddingVertical: 7,
    borderRadius: Radii.pill,
    borderWidth: 1,
    minHeight: 36,
  },
  statusPillText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 11.5,
  },
  iconButton: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroCard: {
    borderRadius: Radii.xl,
    padding: Spacing.xl,
    gap: Spacing.lg,
  },
  heroTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  heroCopy: {
    flex: 1,
    gap: Spacing.sm,
  },
  heroBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    alignSelf: 'flex-start',
    gap: 5,
    backgroundColor: 'rgba(167, 139, 250, 0.2)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  heroBadgeText: {
    fontFamily: FontFamilies.bodyBold,
    fontSize: 10,
    letterSpacing: 1,
    color: '#E9D5FF',
  },
  heroTitle: {
    fontFamily: FontFamilies.headingExtraBold,
    fontSize: 21,
    lineHeight: 27,
    color: '#FFFFFF',
  },
  heroSubtitle: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13,
    lineHeight: 19,
    color: '#CBD5E1',
  },
  heroIllustration: {
    marginRight: -6,
  },
  heroCta: {
    borderRadius: Radii.md,
  },
  noticeTitle: {
    fontFamily: FontFamilies.headingSemiBold,
    fontSize: 14,
    marginBottom: 2,
  },
  noticeBody: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12.5,
    lineHeight: 18,
  },
  sectionBlock: {
    gap: Spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 17,
  },
  linkBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    minHeight: 36,
    paddingHorizontal: 8,
  },
  linkText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 13.5,
  },
  recentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  recentInfo: {
    flex: 1,
    gap: 4,
  },
  recentMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  recentFilename: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12,
    flex: 1,
  },
  recentJobTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 16,
  },
  recentSub: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12.5,
  },
  scoreBadge: {
    width: 72,
    height: 72,
    borderRadius: 36,
    borderWidth: 3,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreBadgeValue: {
    fontFamily: FontFamilies.headingExtraBold,
    fontSize: 18,
  },
  scoreBadgeLabel: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 9.5,
  },
  emptyRecent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  emptyCopy: {
    flex: 1,
    gap: 4,
  },
  emptyTitle: {
    fontFamily: FontFamilies.headingSemiBold,
    fontSize: 15,
  },
  emptyDesc: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13,
    lineHeight: 19,
  },
  tipsTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  tipsGrid: {
    gap: Spacing.md,
  },
  tipHeader: {
    flexDirection: 'row',
    marginBottom: Spacing.sm,
  },
  tipTag: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  tipTagText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 11,
  },
  tipTitle: {
    fontFamily: FontFamilies.headingSemiBold,
    fontSize: 15,
    marginBottom: 4,
  },
  tipDesc: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13.5,
    lineHeight: 20,
  },
});
