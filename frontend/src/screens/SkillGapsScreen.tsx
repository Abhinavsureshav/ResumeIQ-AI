import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  ArrowLeft,
  CheckCircle2,
  Lightbulb,
  ShieldCheck,
  Target,
} from 'lucide-react-native';
import React, { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  ExpandableRequirementCard,
  MotionButton,
  SurfaceCard,
} from '@/components/common';
import { EmptyHistoryIllustration } from '@/components/illustrations';
import { useAppState } from '@/hooks/useAppState';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotionConfig } from '@/hooks/useMotionConfig';
import { useAppTheme } from '@/theme';
import { FontFamilies, Palette, Radii, Spacing } from '@/theme/tokens';
import { splitRequirements } from '@/utils/analysisHelpers';

export default function SkillGapsScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const { colors } = useAppTheme();
  const { getResultById } = useAppState();
  const { selection } = useHaptics();
  const { shouldReduceMotion } = useMotionConfig();

  const session = useMemo(
    () => getResultById(typeof id === 'string' ? id : 'current'),
    [getResultById, id]
  );

  if (!session) {
    return (
      <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
        <View style={styles.emptyWrap}>
          <EmptyHistoryIllustration size={140} />
          <Text style={[styles.emptyTitle, { color: colors.text }]}>
            No skill gap report loaded
          </Text>
          <MotionButton label="Back to Home" onPress={() => router.replace('/(tabs)')} />
        </View>
      </SafeAreaView>
    );
  }

  const { result } = session;
  const { essentialGaps, desirableGaps, strengths } = splitRequirements(result);
  const recommendations = result.recommendations || [];

  const entering = (delay: number) =>
    shouldReduceMotion ? undefined : FadeInDown.delay(delay).duration(320);

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <View style={styles.topBar}>
        <Pressable
          onPress={() => {
            selection();
            router.back();
          }}
          accessibilityRole="button"
          accessibilityLabel="Back to analysis results"
          style={[
            styles.iconBtn,
            { backgroundColor: colors.surface, borderColor: colors.cardBorder },
          ]}
        >
          <ArrowLeft size={20} color={colors.text} />
        </Pressable>

        <Text style={[styles.headerTitle, { color: colors.text }]} numberOfLines={1}>
          Skill Gaps &amp; Growth
        </Text>

        <View style={styles.placeholderBtn} />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Role Banner & Honest Guidance Notice */}
        <Animated.View entering={entering(0)}>
          <SurfaceCard>
            <View style={styles.bannerHeader}>
              <Target size={19} color={colors.primary} />
              <Text style={[styles.bannerTitle, { color: colors.text }]}>
                {result.job_title?.trim() || 'Target Role'}
              </Text>
            </View>
            <Text style={[styles.bannerSub, { color: colors.textSecondary }]}>
              Generated directly from extracted requirements and verified resume evidence. Focus
              on presenting authentic work clearly or bridging genuine gaps — never fabricate
              experience or credentials.
            </Text>

            <View style={styles.summaryPills}>
              <View style={[styles.pill, { backgroundColor: colors.errorSoft }]}>
                <Text style={[styles.pillText, { color: colors.error }]}>
                  {essentialGaps.length} Essential Gaps
                </Text>
              </View>
              <View style={[styles.pill, { backgroundColor: colors.warningSoft }]}>
                <Text style={[styles.pillText, { color: colors.warning }]}>
                  {desirableGaps.length} Desirable Gaps
                </Text>
              </View>
              <View style={[styles.pill, { backgroundColor: colors.successSoft }]}>
                <Text style={[styles.pillText, { color: colors.success }]}>
                  {strengths.length} Strengths
                </Text>
              </View>
            </View>
          </SurfaceCard>
        </Animated.View>

        {/* Essential Skill Gaps */}
        <Animated.View entering={entering(80)} style={styles.sectionGroup}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Essential Skill Gaps
            </Text>
            <View style={[styles.priorityTag, { backgroundColor: colors.errorSoft }]}>
              <Text style={[styles.priorityTagText, { color: colors.error }]}>
                HIGH PRIORITY
              </Text>
            </View>
          </View>

          {essentialGaps.length > 0 ? (
            <View style={styles.cardsStack}>
              {essentialGaps.map((item, idx) => (
                <ExpandableRequirementCard
                  key={`eg-${idx}-${item.name}`}
                  requirement={item}
                  defaultExpanded={idx === 0}
                />
              ))}
            </View>
          ) : (
            <SurfaceCard>
              <View style={styles.allGoodRow}>
                <CheckCircle2 size={18} color={colors.success} />
                <Text style={[styles.allGoodText, { color: colors.textSecondary }]}>
                  All extracted essential requirements have supporting evidence in your resume.
                </Text>
              </View>
            </SurfaceCard>
          )}
        </Animated.View>

        {/* Desirable Skill Gaps */}
        <Animated.View entering={entering(140)} style={styles.sectionGroup}>
          <View style={styles.sectionHeader}>
            <Text style={[styles.sectionTitle, { color: colors.text }]}>
              Desirable Skill Gaps
            </Text>
            <View style={[styles.priorityTag, { backgroundColor: colors.warningSoft }]}>
              <Text style={[styles.priorityTagText, { color: colors.warning }]}>
                NICE TO HAVE
              </Text>
            </View>
          </View>

          {desirableGaps.length > 0 ? (
            <View style={styles.cardsStack}>
              {desirableGaps.map((item, idx) => (
                <ExpandableRequirementCard
                  key={`dg-${idx}-${item.name}`}
                  requirement={item}
                />
              ))}
            </View>
          ) : (
            <SurfaceCard>
              <Text style={[styles.allGoodText, { color: colors.textSecondary }]}>
                No missing or partial desirable requirements detected.
              </Text>
            </SurfaceCard>
          )}
        </Animated.View>

        {/* Recommended Improvement Actions */}
        <Animated.View entering={entering(200)}>
          <SurfaceCard>
            <View style={styles.bannerHeader}>
              <Lightbulb size={18} color={Palette.primary} />
              <Text style={[styles.bannerTitle, { color: colors.text }]}>
                Recommended Improvement Actions
              </Text>
            </View>

            {recommendations.length > 0 ? (
              <View style={styles.actionsList}>
                {recommendations.map((action, idx) => (
                  <View key={`act-${idx}`} style={styles.actionRow}>
                    <View style={[styles.actionNum, { backgroundColor: colors.primarySoft }]}>
                      <Text style={[styles.actionNumText, { color: colors.primary }]}>
                        {idx + 1}
                      </Text>
                    </View>
                    <Text style={[styles.actionText, { color: colors.textSecondary }]}>
                      {action}
                    </Text>
                  </View>
                ))}
              </View>
            ) : (
              <Text style={[styles.allGoodText, { color: colors.textSecondary }]}>
                No additional recommendations were returned by the analysis engine.
              </Text>
            )}
          </SurfaceCard>
        </Animated.View>

        {/* Existing Strengths */}
        <Animated.View entering={entering(260)} style={styles.sectionGroup}>
          <View style={styles.sectionHeader}>
            <View style={styles.strengthHeader}>
              <ShieldCheck size={18} color={colors.success} />
              <Text style={[styles.sectionTitle, { color: colors.text }]}>
                Existing Evidenced Strengths ({strengths.length})
              </Text>
            </View>
          </View>

          {strengths.length > 0 ? (
            <View style={styles.cardsStack}>
              {strengths.map((item, idx) => (
                <ExpandableRequirementCard
                  key={`str-${idx}-${item.name}`}
                  requirement={item}
                />
              ))}
            </View>
          ) : (
            <SurfaceCard>
              <Text style={[styles.allGoodText, { color: colors.textSecondary }]}>
                No fully matched requirements were detected in this evaluation.
              </Text>
            </SurfaceCard>
          )}
        </Animated.View>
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
  placeholderBtn: {
    width: 44,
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
  bannerHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: Spacing.sm,
  },
  bannerTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 16.5,
    flex: 1,
  },
  bannerSub: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13.5,
    lineHeight: 20,
  },
  summaryPills: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
    marginTop: Spacing.md,
  },
  pill: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  pillText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 12,
  },
  sectionGroup: {
    gap: Spacing.sm,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  strengthHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  sectionTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 17,
  },
  priorityTag: {
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  priorityTagText: {
    fontFamily: FontFamilies.bodyBold,
    fontSize: 10,
    letterSpacing: 0.7,
  },
  cardsStack: {
    gap: Spacing.sm,
  },
  allGoodRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  allGoodText: {
    flex: 1,
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13.5,
    lineHeight: 20,
  },
  actionsList: {
    gap: Spacing.md,
    marginTop: Spacing.xs,
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  actionNum: {
    width: 24,
    height: 24,
    borderRadius: 12,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  actionNumText: {
    fontFamily: FontFamilies.bodyBold,
    fontSize: 12,
  },
  actionText: {
    flex: 1,
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13.5,
    lineHeight: 20,
  },
  emptyWrap: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.xxl,
    gap: Spacing.md,
  },
  emptyTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 19,
  },
});
