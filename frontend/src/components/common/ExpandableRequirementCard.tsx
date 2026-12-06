import { AlertCircle, CheckCircle2, ChevronDown, HelpCircle } from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Animated, {
  FadeIn,
  useAnimatedStyle,
  useSharedValue,
  withTiming,
} from 'react-native-reanimated';

import { useHaptics } from '@/hooks/useHaptics';
import { useMotionConfig } from '@/hooks/useMotionConfig';
import { useAppTheme } from '@/theme';
import { FontFamilies, Radii, Spacing } from '@/theme/tokens';
import type { RequirementDetail } from '@/types/api';
import { getStatusLabel } from '@/utils/analysisHelpers';
import { formatCategoryLabel } from '@/utils/formatters';

interface ExpandableRequirementCardProps {
  requirement: RequirementDetail;
  defaultExpanded?: boolean;
}

export function ExpandableRequirementCard({
  requirement,
  defaultExpanded = false,
}: ExpandableRequirementCardProps) {
  const { colors } = useAppTheme();
  const { shouldReduceMotion } = useMotionConfig();
  const { selection } = useHaptics();
  const [expanded, setExpanded] = useState(defaultExpanded);

  const rotation = useSharedValue(defaultExpanded ? 180 : 0);

  const statusConfig =
    requirement.status === 'matched'
      ? {
          color: colors.success,
          bg: colors.successSoft,
          icon: <CheckCircle2 size={15} color={colors.success} />,
        }
      : requirement.status === 'partial'
        ? {
            color: colors.warning,
            bg: colors.warningSoft,
            icon: <AlertCircle size={15} color={colors.warning} />,
          }
        : {
            color: colors.error,
            bg: colors.errorSoft,
            icon: <HelpCircle size={15} color={colors.error} />,
          };

  const toggleExpand = () => {
    selection();
    const next = !expanded;
    setExpanded(next);
    if (shouldReduceMotion) {
      rotation.value = next ? 180 : 0;
    } else {
      rotation.value = withTiming(next ? 180 : 0, { duration: 220 });
    }
  };

  const chevronStyle = useAnimatedStyle(() => ({
    transform: [{ rotate: `${rotation.value}deg` }],
  }));

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.surface,
          borderColor: colors.cardBorder,
        },
      ]}
    >
      <Pressable
        onPress={toggleExpand}
        accessibilityRole="button"
        accessibilityState={{ expanded }}
        accessibilityLabel={`${requirement.name}, ${getStatusLabel(requirement.status)}`}
        style={styles.headerPressable}
      >
        <View style={styles.leftContent}>
          <Text style={[styles.title, { color: colors.text }]}>{requirement.name}</Text>
          <View style={styles.metaRow}>
            <View style={[styles.metaChip, { backgroundColor: colors.surfaceElevated }]}>
              <Text style={[styles.metaText, { color: colors.textSecondary }]}>
                {formatCategoryLabel(requirement.category)}
              </Text>
            </View>
            <View style={[styles.metaChip, { backgroundColor: colors.primarySoft }]}>
              <Text style={[styles.metaText, { color: colors.primary }]}>
                {requirement.priority.charAt(0).toUpperCase() + requirement.priority.slice(1)}
              </Text>
            </View>
          </View>
        </View>

        <View style={styles.rightControls}>
          <View style={[styles.statusPill, { backgroundColor: statusConfig.bg }]}>
            {statusConfig.icon}
            <Text style={[styles.statusText, { color: statusConfig.color }]}>
              {getStatusLabel(requirement.status)}
            </Text>
          </View>
          <Animated.View style={chevronStyle}>
            <ChevronDown size={18} color={colors.textMuted} />
          </Animated.View>
        </View>
      </Pressable>

      {expanded ? (
        <Animated.View
          entering={shouldReduceMotion ? undefined : FadeIn.duration(180)}
          style={[styles.expandedBody, { borderTopColor: colors.divider }]}
        >
          <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>RESUME EVIDENCE</Text>
          {requirement.evidence ? (
            <View
              style={[
                styles.evidenceBox,
                {
                  backgroundColor: colors.surfaceElevated,
                  borderLeftColor: statusConfig.color,
                },
              ]}
            >
              <Text style={[styles.evidenceText, { color: colors.text }]}>
                &ldquo;{requirement.evidence}&rdquo;
              </Text>
            </View>
          ) : (
            <Text style={[styles.noEvidenceText, { color: colors.textSecondary }]}>
              No direct textual evidence was verified in the uploaded resume. (Absence of evidence
              does not mean you lack this skill.)
            </Text>
          )}

          {requirement.reason ? (
            <View style={styles.reasonBlock}>
              <Text style={[styles.sectionLabel, { color: colors.textMuted }]}>EXPLANATION</Text>
              <Text style={[styles.reasonText, { color: colors.textSecondary }]}>
                {requirement.reason}
              </Text>
            </View>
          ) : null}
        </Animated.View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: Radii.md,
    borderWidth: 1,
    overflow: 'hidden',
  },
  headerPressable: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: Spacing.lg,
    gap: Spacing.md,
    minHeight: 64,
  },
  leftContent: {
    flex: 1,
    gap: 6,
  },
  title: {
    fontFamily: FontFamilies.headingSemiBold,
    fontSize: 15,
    lineHeight: 21,
  },
  metaRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  metaChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  metaText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 11,
  },
  rightControls: {
    alignItems: 'flex-end',
    gap: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
    paddingHorizontal: 9,
    paddingVertical: 4,
    borderRadius: Radii.pill,
  },
  statusText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 11.5,
  },
  expandedBody: {
    borderTopWidth: 1,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md,
    gap: Spacing.sm,
  },
  sectionLabel: {
    fontFamily: FontFamilies.bodyBold,
    fontSize: 10.5,
    letterSpacing: 0.8,
  },
  evidenceBox: {
    borderLeftWidth: 3,
    borderRadius: Radii.sm,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
  evidenceText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 13,
    lineHeight: 19,
  },
  noEvidenceText: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13,
    lineHeight: 19,
  },
  reasonBlock: {
    marginTop: Spacing.xs,
    gap: 4,
  },
  reasonText: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13.5,
    lineHeight: 20,
  },
});
