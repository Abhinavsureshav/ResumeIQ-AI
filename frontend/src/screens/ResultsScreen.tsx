import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  BookmarkPlus,
  CheckCircle2,
  FileDown,
  Info,
  Layers,
  ShieldAlert,
  Sparkles,
  Target,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
import {
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AnimatedCircularGauge,
  ExpandableRequirementCard,
  MotionButton,
  SurfaceCard,
} from '@/components/common';
import { EmptyHistoryIllustration } from '@/components/illustrations';
import { useAppState } from '@/hooks/useAppState';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotionConfig } from '@/hooks/useMotionConfig';
import { generateAndSharePdfReport } from '@/services/pdfReportService';
import { useAppTheme } from '@/theme';
import { FontFamilies, Palette, Radii, Spacing } from '@/theme/tokens';
import { getScoreColor, splitRequirements } from '@/utils/analysisHelpers';
import { formatAnalysisDate, formatSectionLabel } from '@/utils/formatters';

export default function ResultsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const {
    getResultById,
    saveActiveSessionToHistory,
    updateSettings,
    resetDraft,
  } = useAppState();
  const { notifySuccess, notifyError, selection } = useHaptics();
  const { shouldReduceMotion } = useMotionConfig();

  const [exportingPdf, setExportingPdf] = useState(false);
  const [savingHistory, setSavingHistory] = useState(false);

  const session = useMemo(
    () => getResultById(typeof id === 'string' ? id : 'current'),
    [getResultById, id]
  );

  if (!session) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.notFoundWrap}>
          <EmptyHistoryIllustration size={150} />
          <Text style={[styles.notFoundTitle, { color: colors.text }]}>
            Analysis result unavailable
          </Text>
          <Text style={[styles.notFoundSub, { color: colors.textSecondary }]}>
            This report is no longer in memory or was removed from local history.
          </Text>
          <MotionButton label="Back to Home" onPress={() => router.replace('/(tabs)')} />
        </View>
      </SafeAreaView>
    );
  }

  const { result } = session;
  const { essential, desirable, eligibility } = splitRequirements(result);
  const scoreColor = getScoreColor(result.ats_score);
  const format = result.format_analysis;
  const recommendations = result.recommendations || [];
  const hasSummary = Boolean(result.summary && result.summary.trim().length > 0);

  const entering = (delay: number) =>
    shouldReduceMotion ? undefined : FadeInDown.delay(delay).duration(340);

  const handleExportPdf = async () => {
    if (exportingPdf) return;
    setExportingPdf(true);
    try {
      const outcome = await generateAndSharePdfReport(result, session.createdAt);
      notifySuccess();
      if (!outcome.shared) {
        Alert.alert('PDF Generated', `Report saved at:\n${outcome.uri}`);
      }
    } catch (error) {
      notifyError();
      Alert.alert(
        'Export Failed',
        error instanceof Error ? error.message : 'Unable to create PDF report.'
      );
    } finally {
      setExportingPdf(false);
    }
  };

  const handleExplicitSaveToHistory = async () => {
    if (savingHistory || session.savedToHistory) return;
    setSavingHistory(true);
    try {
      await updateSettings({ saveHistoryConsent: true });
      await saveActiveSessionToHistory();
      notifySuccess();
    } catch {
      notifyError();
    } finally {
      setSavingHistory(false);
    }
  };

  const totalCount = Math.max(
    1,
    result.matched_requirements.length +
      result.partial_requirements.length +
      result.missing_requirements.length
  );

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      {/* Top Bar */}
      <View style={styles.topBar}>
        <Pressable
          onPress={() => {
            selection();
            if (router.canGoBack()) {
              router.back();
            } else {
              router.replace('/(tabs)');
            }
          }}
          accessibilityRole="button"
          accessibilityLabel="Back"
          style={[
            styles.iconBtn,
            { backgroundColor: colors.surface, borderColor: colors.cardBorder },
          ]}
        >
          <ArrowLeft size={20} color={colors.text} />
        </Pressable>

        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
          Analysis Report
        </Text>

        <Pressable
          onPress={handleExportPdf}
          disabled={exportingPdf}
          accessibilityRole="button"
          accessibilityLabel="Export PDF report"
          style={[
            styles.iconBtn,
            { backgroundColor: colors.primarySoft, borderColor: colors.cardBorder },
          ]}
        >
          <FileDown size={19} color={colors.primary} />
        </Pressable>
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Hero Score Card */}
        <Animated.View entering={entering(0)}>
          <SurfaceCard>
            <View style={styles.heroHeader}>
              <Text style={[styles.jobTitle, { color: colors.text }]}>
                {result.job_title?.trim() || 'Target Role Evaluation'}
              </Text>
              <Text style={[styles.metaLine, { color: colors.textSecondary }]}>
                {result.filename} · {result.word_count} words ·{' '}
                {formatAnalysisDate(session.createdAt)}
              </Text>
            </View>

            <View style={styles.gaugeRow}>
              <AnimatedCircularGauge
                score={result.ats_score}
                size={154}
                subtitle="Est. Match"
              />

              <View style={styles.gaugeStats}>
                <View
                  style={[
                    styles.ratingBadge,
                    { backgroundColor: colors.surfaceElevated, borderColor: scoreColor },
                  ]}
                >
                  <Text style={[styles.ratingText, { color: scoreColor }]}>
                    {result.rating}
                  </Text>
                </View>

                <Text style={[styles.pointsText, { color: colors.text }]}>
                  {result.earned_points} / {result.total_points} weighted pts
                </Text>
                <Text style={[styles.methodText, { color: colors.textMuted }]}>
                  {result.total_requirements} requirements evaluated
                </Text>

                {/* Proportional Breakdown Bar */}
                <View style={styles.stackedBar}>
                  <View
                    style={[
                      styles.barSegment,
                      {
                        flex: result.matched_requirements.length || 0.001,
                        backgroundColor: colors.success,
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.barSegment,
                      {
                        flex: result.partial_requirements.length || 0.001,
                        backgroundColor: colors.warning,
                      },
                    ]}
                  />
                  <View
                    style={[
                      styles.barSegment,
                      {
                        flex: result.missing_requirements.length || 0.001,
                        backgroundColor: colors.error,
                      },
                    ]}
                  />
                </View>
              </View>
            </View>

            {/* Semantic Count Pills */}
            <View style={styles.countsRow}>
              <View style={[styles.countChip, { backgroundColor: colors.successSoft }]}>
                <Text style={[styles.countValue, { color: colors.success }]}>
                  {result.matched_requirements.length}
                </Text>
                <Text style={[styles.countLabel, { color: colors.success }]}>Matched</Text>
              </View>
              <View style={[styles.countChip, { backgroundColor: colors.warningSoft }]}>
                <Text style={[styles.countValue, { color: colors.warning }]}>
                  {result.partial_requirements.length}
                </Text>
                <Text style={[styles.countLabel, { color: colors.warning }]}>Partial</Text>
              </View>
              <View style={[styles.countChip, { backgroundColor: colors.errorSoft }]}>
                <Text style={[styles.countValue, { color: colors.error }]}>
                  {result.missing_requirements.length}
                </Text>
                <Text style={[styles.countLabel, { color: colors.error }]}>
                  Not Evidenced
                </Text>
              </View>
            </View>

            {/* Disclaimer Banner */}
            <View
              style={[
                styles.disclaimerBox,
                { backgroundColor: colors.surfaceElevated },
              ]}
            >
              <Info size={15} color={colors.primary} style={{ marginTop: 2 }} />
              <Text style={[styles.disclaimerText, { color: colors.textSecondary }]}>
                <Text style={{ fontFamily: FontFamilies.bodySemiBold, color: colors.text }}>
                  Estimated Resume Match (not an official ATS score).
                </Text>{' '}
                &ldquo;Not Evidenced&rdquo; means the skill was not verified in the uploaded text
                ({Math.round((result.missing_requirements.length / totalCount) * 100)}% of
                scorable criteria) — it does not mean you lack that capability.
              </Text>
            </View>
          </SurfaceCard>
        </Animated.View>

        {/* Explicit History Consent Save Prompt */}
        {!session.savedToHistory ? (
          <Animated.View entering={entering(60)}>
            <SurfaceCard
              style={{
                borderColor: colors.primary,
                backgroundColor: colors.primarySoft,
              }}
              padding={Spacing.md}
            >
              <View style={styles.savePromptRow}>
                <View style={styles.savePromptCopy}>
                  <Text style={[styles.savePromptTitle, { color: colors.text }]}>
                    Save report summary to History?
                  </Text>
                  <Text style={[styles.savePromptDesc, { color: colors.textSecondary }]}>
                    Stores only structured match insights locally — never your raw resume text.
                  </Text>
                </View>
                <Pressable
                  onPress={handleExplicitSaveToHistory}
                  disabled={savingHistory}
                  accessibilityRole="button"
                  accessibilityLabel="Save analysis summary to local history"
                  style={[styles.saveChipBtn, { backgroundColor: colors.primary }]}
                >
                  <BookmarkPlus size={15} color="#FFFFFF" />
                  <Text style={styles.saveChipText}>Save</Text>
                </Pressable>
              </View>
            </SurfaceCard>
          </Animated.View>
        ) : null}

        {/* Action Shortcuts: Skill Gaps & PDF */}
        <Animated.View entering={entering(100)} style={styles.dualActionRow}>
          <View style={styles.flexItem}>
            <MotionButton
              label="Skill Gaps Plan"
              onPress={() => router.push(`/results/skill-gaps?id=${session.id}`)}
              icon={<Target size={17} color="#FFFFFF" />}
            />
          </View>
          <View style={styles.flexItem}>
            <MotionButton
              label={exportingPdf ? 'Exporting...' : 'Share PDF'}
              variant="secondary"
              loading={exportingPdf}
              onPress={handleExportPdf}
              icon={<FileDown size={17} color={colors.primary} />}
            />
          </View>
        </Animated.View>

        {/* AI Summary */}
        <Animated.View entering={entering(140)}>
          <SurfaceCard>
            <View style={styles.cardHeaderRow}>
              <Sparkles size={17} color={colors.primary} />
              <Text style={[styles.cardTitle, { color: colors.text }]}>
                AI Evaluation Summary
              </Text>
            </View>
            <Text style={[styles.summaryText, { color: colors.textSecondary }]}>
              {hasSummary
                ? result.summary
                : 'No narrative summary was returned for this evaluation. Review the requirement evidence breakdown below.'}
            </Text>
          </SurfaceCard>
        </Animated.View>

        {/* Resume Structure Analysis */}
        {format ? (
          <Animated.View entering={entering(180)}>
            <SurfaceCard>
              <View style={styles.formatTopRow}>
                <View style={styles.cardHeaderRow}>
                  <Layers size={17} color={colors.primary} />
                  <Text style={[styles.cardTitle, { color: colors.text }]}>
                    Resume Structure Score
                  </Text>
                </View>
                <View style={[styles.formatPill, { backgroundColor: colors.primarySoft }]}>
                  <Text style={[styles.formatPillText, { color: colors.primary }]}>
                    {format.format_score}%
                  </Text>
                </View>
              </View>

              <View style={[styles.progressTrack, { backgroundColor: colors.surfaceElevated }]}>
                <View
                  style={[
                    styles.progressFill,
                    {
                      width: `${Math.min(100, Math.max(0, format.format_score))}%`,
                      backgroundColor: getScoreColor(format.format_score),
                    },
                  ]}
                />
              </View>

              <Text style={[styles.subLabel, { color: colors.textMuted }]}>
                DETECTED SECTIONS
              </Text>
              <View style={styles.tagWrap}>
                {format.detected_sections.length > 0 ? (
                  format.detected_sections.map((sec) => (
                    <View
                      key={sec}
                      style={[styles.sectionChip, { backgroundColor: colors.successSoft }]}
                    >
                      <CheckCircle2 size={12} color={colors.success} />
                      <Text style={[styles.sectionChipText, { color: colors.success }]}>
                        {formatSectionLabel(sec)}
                      </Text>
                    </View>
                  ))
                ) : (
                  <Text style={[styles.emptyInline, { color: colors.textSecondary }]}>
                    No standard headings detected
                  </Text>
                )}
              </View>

              {format.missing_sections.length > 0 ? (
                <>
                  <Text
                    style={[
                      styles.subLabel,
                      { color: colors.textMuted, marginTop: Spacing.md },
                    ]}
                  >
                    MISSING STANDARD SECTIONS
                  </Text>
                  <View style={styles.tagWrap}>
                    {format.missing_sections.map((sec) => (
                      <View
                        key={sec}
                        style={[
                          styles.sectionChip,
                          { backgroundColor: colors.surfaceElevated },
                        ]}
                      >
                        <Text
                          style={[styles.sectionChipText, { color: colors.textSecondary }]}
                        >
                          {formatSectionLabel(sec)}
                        </Text>
                      </View>
                    ))}
                  </View>
                </>
              ) : null}
            </SurfaceCard>
          </Animated.View>
        ) : null}

        {/* Essential Requirements */}
        <Animated.View entering={entering(220)} style={styles.sectionGroup}>
          <View style={styles.groupHeader}>
            <Text style={[styles.groupTitle, { color: colors.text }]}>
              Essential Requirements ({essential.length})
            </Text>
            <Text style={[styles.groupSub, { color: colors.textSecondary }]}>
              Weighted 3x in estimated match score
            </Text>
          </View>

          {essential.length > 0 ? (
            <View style={styles.reqList}>
              {essential.map((req, idx) => (
                <ExpandableRequirementCard
                  key={`ess-${idx}-${req.name}`}
                  requirement={req}
                  defaultExpanded={idx === 0}
                />
              ))}
            </View>
          ) : (
            <SurfaceCard>
              <Text style={[styles.emptyInline, { color: colors.textSecondary }]}>
                No essential requirements were separated for this role.
              </Text>
            </SurfaceCard>
          )}
        </Animated.View>

        {/* Desirable Requirements */}
        <Animated.View entering={entering(260)} style={styles.sectionGroup}>
          <View style={styles.groupHeader}>
            <Text style={[styles.groupTitle, { color: colors.text }]}>
              Desirable Requirements ({desirable.length})
            </Text>
            <Text style={[styles.groupSub, { color: colors.textSecondary }]}>
              Weighted 1x in estimated match score
            </Text>
          </View>

          {desirable.length > 0 ? (
            <View style={styles.reqList}>
              {desirable.map((req, idx) => (
                <ExpandableRequirementCard
                  key={`des-${idx}-${req.name}`}
                  requirement={req}
                />
              ))}
            </View>
          ) : (
            <SurfaceCard>
              <Text style={[styles.emptyInline, { color: colors.textSecondary }]}>
                No desirable requirements were extracted from this job description.
              </Text>
            </SurfaceCard>
          )}
        </Animated.View>

        {/* Separate Eligibility & Security Clearance Checks */}
        <Animated.View entering={entering(300)} style={styles.sectionGroup}>
          <View style={styles.groupHeader}>
            <View style={styles.cardHeaderRow}>
              <ShieldAlert size={17} color={Palette.warning} />
              <Text style={[styles.groupTitle, { color: colors.text }]}>
                Eligibility &amp; Clearance Checks ({eligibility.length})
              </Text>
            </View>
            <Text style={[styles.groupSub, { color: colors.textSecondary }]}>
              Tracked separately from skill scoring — confirm clearance or eligibility directly
              with the employer.
            </Text>
          </View>

          {eligibility.length > 0 ? (
            <View style={styles.reqList}>
              {eligibility.map((req, idx) => (
                <ExpandableRequirementCard
                  key={`elig-${idx}-${req.name}`}
                  requirement={req}
                />
              ))}
            </View>
          ) : (
            <SurfaceCard>
              <Text style={[styles.emptyInline, { color: colors.textSecondary }]}>
                No separate security clearance or formal eligibility requirements were identified.
              </Text>
            </SurfaceCard>
          )}
        </Animated.View>

        {/* Personalized Recommendations */}
        <Animated.View entering={entering(340)}>
          <SurfaceCard>
            <Text style={[styles.cardTitle, { color: colors.text, marginBottom: Spacing.sm }]}>
              Personalized Recommendations
            </Text>
            {recommendations.length > 0 ? (
              <View style={styles.recList}>
                {recommendations.map((rec, idx) => (
                  <View key={`rec-${idx}`} style={styles.recRow}>
                    <View style={[styles.recBullet, { backgroundColor: colors.primarySoft }]}>
                      <Text style={[styles.recNum, { color: colors.primary }]}>{idx + 1}</Text>
                    </View>
                    <Text style={[styles.recText, { color: colors.textSecondary }]}>
                      {rec}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={[styles.emptyInline, { color: colors.textSecondary }]}>
                No additional recommendations were generated for this evaluation.
              </Text>
            )}
          </SurfaceCard>
        </Animated.View>

        {/* Analyze Another */}
        <MotionButton
          label="Analyze Another Resume"
          variant="outline"
          onPress={() => {
            resetDraft();
            router.replace('/(tabs)/analyze');
          }}
        />
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    gap: Spacing.md,
  },
  iconBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 17,
    flex: 1,
    textAlign: 'center',
  },
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.lg,
  },
  heroHeader: {
    gap: 4,
    marginBottom: Spacing.lg,
  },
  jobTitle: {
    fontFamily: FontFamilies.headingExtraBold,
    fontSize: 21,
    lineHeight: 27,
  },
  metaLine: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12.5,
  },
  gaugeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.lg,
  },
  gaugeStats: {
    flex: 1,
    gap: Spacing.sm,
  },
  ratingBadge: {
    alignSelf: 'flex-start',
    borderWidth: 1.5,
    paddingHorizontal: 12,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  ratingText: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 13,
  },
  pointsText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 14,
  },
  methodText: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12,
  },
  stackedBar: {
    flexDirection: 'row',
    height: 8,
    borderRadius: Radii.pill,
    overflow: 'hidden',
    gap: 2,
    marginTop: 2,
  },
  barSegment: {
    height: 8,
  },
  countsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
    marginTop: Spacing.lg,
  },
  countChip: {
    flex: 1,
    borderRadius: Radii.md,
    paddingVertical: Spacing.sm,
    alignItems: 'center',
  },
  countValue: {
    fontFamily: FontFamilies.headingExtraBold,
    fontSize: 18,
  },
  countLabel: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 11,
  },
  disclaimerBox: {
    marginTop: Spacing.md,
    borderRadius: Radii.md,
    padding: Spacing.md,
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.sm,
  },
  disclaimerText: {
    flex: 1,
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12,
    lineHeight: 17.5,
  },
  savePromptRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  savePromptCopy: {
    flex: 1,
    gap: 2,
  },
  savePromptTitle: {
    fontFamily: FontFamilies.headingSemiBold,
    fontSize: 14,
  },
  savePromptDesc: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12,
    lineHeight: 17,
  },
  saveChipBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radii.pill,
    minHeight: 40,
  },
  saveChipText: {
    fontFamily: FontFamilies.bodySemiBold,
    color: '#FFFFFF',
    fontSize: 13,
  },
  dualActionRow: {
    flexDirection: 'row',
    gap: Spacing.md,
  },
  flexItem: {
    flex: 1,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.sm,
  },
  cardTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 16,
  },
  summaryText: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 14,
    lineHeight: 21,
  },
  formatTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  formatPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  formatPillText: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 13,
  },
  progressTrack: {
    height: 8,
    borderRadius: Radii.pill,
    overflow: 'hidden',
    marginTop: Spacing.xs,
    marginBottom: Spacing.md,
  },
  progressFill: {
    height: 8,
    borderRadius: Radii.pill,
  },
  subLabel: {
    fontFamily: FontFamilies.bodyBold,
    fontSize: 10.5,
    letterSpacing: 0.8,
    marginBottom: Spacing.xs,
  },
  tagWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  sectionChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  sectionChipText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 12,
  },
  sectionGroup: {
    gap: Spacing.md,
  },
  groupHeader: {
    gap: 2,
  },
  groupTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 17,
  },
  groupSub: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12.5,
  },
  reqList: {
    gap: Spacing.sm,
  },
  recList: {
    gap: Spacing.md,
  },
  recRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  recBullet: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  recNum: {
    fontFamily: FontFamilies.bodyBold,
    fontSize: 12,
  },
  recText: {
    flex: 1,
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13.5,
    lineHeight: 20,
  },
  emptyInline: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13.5,
    lineHeight: 20,
  },
  notFoundWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
    gap: Spacing.md,
  },
  notFoundTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 20,
  },
  notFoundSub: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 14,
    textAlign: 'center',
    lineHeight: 20,
  },
});
