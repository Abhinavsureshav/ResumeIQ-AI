import { useRouter } from 'expo-router';
import {
  FileText,
  Search,
  ShieldCheck,
  Trash2,
  X,
} from 'lucide-react-native';
import React, { useMemo, useState } from 'react';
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
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MotionButton, SurfaceCard } from '@/components/common';
import { EmptyHistoryIllustration } from '@/components/illustrations';
import { useAppState } from '@/hooks/useAppState';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotionConfig } from '@/hooks/useMotionConfig';
import { filterAndSortHistory } from '@/storage/historyStorage';
import { useAppTheme } from '@/theme';
import { FontFamilies, Radii, Spacing } from '@/theme/tokens';
import type { HistorySortOption } from '@/types/history';
import { getScoreColor } from '@/utils/analysisHelpers';
import { formatAnalysisDate } from '@/utils/formatters';

const SORT_OPTIONS: { value: HistorySortOption; label: string }[] = [
  { value: 'newest', label: 'Newest' },
  { value: 'score_desc', label: 'Highest Score' },
  { value: 'job_title', label: 'Job Title' },
];

export default function HistoryScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const {
    history,
    settings,
    updateSettings,
    removeHistoryItem,
    clearAllHistory,
  } = useAppState();
  const { selection, notifySuccess } = useHaptics();
  const { shouldReduceMotion } = useMotionConfig();

  const [searchQuery, setSearchQuery] = useState('');
  const [sortBy, setSortBy] = useState<HistorySortOption>('newest');

  const filteredItems = useMemo(
    () => filterAndSortHistory(history, searchQuery, sortBy),
    [history, searchQuery, sortBy]
  );

  const confirmDeleteItem = (id: string, title: string) => {
    selection();
    Alert.alert(
      'Delete Analysis',
      `Remove the saved evaluation for "${title}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: async () => {
            await removeHistoryItem(id);
            notifySuccess();
          },
        },
      ]
    );
  };

  const confirmClearAll = () => {
    selection();
    Alert.alert(
      'Clear All History',
      'Delete all locally saved analysis summaries? This action cannot be undone.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            await clearAllHistory();
            notifySuccess();
          },
        },
      ]
    );
  };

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
        <View style={styles.headerRow}>
          <View>
            <Text style={[styles.title, { color: colors.text }]}>Analysis History</Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              {history.length} saved {history.length === 1 ? 'evaluation' : 'evaluations'}
            </Text>
          </View>

          {history.length > 0 ? (
            <Pressable
              onPress={confirmClearAll}
              accessibilityRole="button"
              accessibilityLabel="Clear all saved history"
              style={[
                styles.clearAllBtn,
                { backgroundColor: colors.errorSoft },
              ]}
            >
              <Trash2 size={15} color={colors.error} />
              <Text style={[styles.clearAllText, { color: colors.error }]}>Clear All</Text>
            </Pressable>
          ) : null}
        </View>

        {/* Explicit Local Storage Consent Card */}
        <SurfaceCard padding={Spacing.md}>
          <View style={styles.consentRow}>
            <View style={[styles.shieldCircle, { backgroundColor: colors.primarySoft }]}>
              <ShieldCheck size={18} color={colors.primary} />
            </View>
            <View style={styles.consentCopy}>
              <Text style={[styles.consentTitle, { color: colors.text }]}>
                Auto-save summaries locally
              </Text>
              <Text style={[styles.consentSub, { color: colors.textSecondary }]}>
                Stores only scores and requirement summaries on-device after consent. Raw resume
                files and extracted text are never stored.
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
              accessibilityLabel="Toggle local history auto-save consent"
            />
          </View>
        </SurfaceCard>

        {/* Search & Sort */}
        <View style={styles.controlsBlock}>
          <View
            style={[
              styles.searchWrap,
              {
                backgroundColor: colors.surface,
                borderColor: colors.cardBorder,
              },
            ]}
          >
            <Search size={18} color={colors.textMuted} />
            <TextInput
              value={searchQuery}
              onChangeText={setSearchQuery}
              placeholder="Search by job title, filename, or rating..."
              placeholderTextColor={colors.textMuted}
              accessibilityLabel="Search analysis history"
              style={[styles.searchInput, { color: colors.text }]}
            />
            {searchQuery.length > 0 ? (
              <Pressable
                onPress={() => {
                  selection();
                  setSearchQuery('');
                }}
                accessibilityRole="button"
                accessibilityLabel="Clear search query"
              >
                <X size={18} color={colors.textMuted} />
              </Pressable>
            ) : null}
          </View>

          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={styles.sortRow}
          >
            {SORT_OPTIONS.map((opt) => {
              const active = sortBy === opt.value;
              return (
                <Pressable
                  key={opt.value}
                  onPress={() => {
                    selection();
                    setSortBy(opt.value);
                  }}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.sortChip,
                    {
                      backgroundColor: active ? colors.primary : colors.surface,
                      borderColor: active ? colors.primary : colors.cardBorder,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.sortChipText,
                      { color: active ? '#FFFFFF' : colors.textSecondary },
                    ]}
                  >
                    {opt.label}
                  </Text>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        {/* History List or Empty State */}
        {filteredItems.length > 0 ? (
          <View style={styles.listStack}>
            {filteredItems.map((item, idx) => {
              const scoreColor = getScoreColor(item.atsScore);
              return (
                <Animated.View
                  key={item.id}
                  entering={
                    shouldReduceMotion
                      ? undefined
                      : FadeInDown.delay(Math.min(idx, 6) * 45).duration(280)
                  }
                >
                  <Pressable
                    onPress={() => {
                      selection();
                      router.push(`/results/${item.id}`);
                    }}
                    accessibilityRole="button"
                    accessibilityLabel={`View report for ${item.jobTitle}, score ${Math.round(item.atsScore)} percent`}
                  >
                    <SurfaceCard>
                      <View style={styles.itemRow}>
                        <View style={styles.itemMain}>
                          <Text
                            style={[styles.itemJobTitle, { color: colors.text }]}
                            numberOfLines={1}
                          >
                            {item.jobTitle}
                          </Text>

                          <View style={styles.itemMetaRow}>
                            <FileText size={13} color={colors.primary} />
                            <Text
                              style={[styles.itemMetaText, { color: colors.textSecondary }]}
                              numberOfLines={1}
                            >
                              {item.filename} · {formatAnalysisDate(item.createdAt)}
                            </Text>
                          </View>

                          <View style={styles.itemFooterRow}>
                            <View
                              style={[
                                styles.ratingPill,
                                { backgroundColor: colors.surfaceElevated },
                              ]}
                            >
                              <Text style={[styles.ratingPillText, { color: scoreColor }]}>
                                {item.rating}
                              </Text>
                            </View>
                            <Text style={[styles.reqSummaryText, { color: colors.textMuted }]}>
                              {item.matchedCount}/{item.totalRequirements} matched
                            </Text>
                          </View>
                        </View>

                        <View style={styles.itemRight}>
                          <View
                            style={[
                              styles.scoreCircle,
                              {
                                borderColor: scoreColor,
                                backgroundColor: colors.surfaceElevated,
                              },
                            ]}
                          >
                            <Text style={[styles.scoreVal, { color: scoreColor }]}>
                              {Math.round(item.atsScore)}%
                            </Text>
                          </View>

                          <Pressable
                            onPress={() => confirmDeleteItem(item.id, item.jobTitle)}
                            accessibilityRole="button"
                            accessibilityLabel={`Delete ${item.jobTitle} analysis`}
                            hitSlop={10}
                            style={styles.deleteBtn}
                          >
                            <Trash2 size={16} color={colors.textMuted} />
                          </Pressable>
                        </View>
                      </View>
                    </SurfaceCard>
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>
        ) : (
          <SurfaceCard>
            <View style={styles.emptyState}>
              <EmptyHistoryIllustration size={150} />
              <Text style={[styles.emptyTitle, { color: colors.text }]}>
                {searchQuery.trim() ? 'No matching evaluations' : 'No saved history yet'}
              </Text>
              <Text style={[styles.emptyDesc, { color: colors.textSecondary }]}>
                {searchQuery.trim()
                  ? 'Try adjusting your search keywords or clearing filters.'
                  : 'Complete a resume analysis and opt in to save summaries locally for quick comparison.'}
              </Text>
              {!searchQuery.trim() ? (
                <MotionButton
                  label="Analyze a Resume"
                  onPress={() => router.push('/(tabs)/analyze')}
                  style={{ alignSelf: 'stretch', marginTop: Spacing.sm }}
                />
              ) : null}
            </View>
          </SurfaceCard>
        )}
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
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  title: {
    fontFamily: FontFamilies.headingExtraBold,
    fontSize: 25,
  },
  subtitle: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13,
    marginTop: 2,
  },
  clearAllBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    minHeight: 38,
  },
  clearAllText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 12.5,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  shieldCircle: {
    width: 38,
    height: 38,
    borderRadius: 19,
    alignItems: 'center',
    justifyContent: 'center',
  },
  consentCopy: {
    flex: 1,
    gap: 2,
  },
  consentTitle: {
    fontFamily: FontFamilies.headingSemiBold,
    fontSize: 14,
  },
  consentSub: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12,
    lineHeight: 17,
  },
  controlsBlock: {
    gap: Spacing.sm,
  },
  searchWrap: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderRadius: Radii.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.md,
    minHeight: 48,
  },
  searchInput: {
    flex: 1,
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 14,
    paddingVertical: Spacing.sm,
  },
  sortRow: {
    gap: Spacing.sm,
  },
  sortChip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radii.pill,
    borderWidth: 1,
    minHeight: 36,
    justifyContent: 'center',
  },
  sortChipText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 12.5,
  },
  listStack: {
    gap: Spacing.md,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  itemMain: {
    flex: 1,
    gap: 6,
  },
  itemJobTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 16,
  },
  itemMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  itemMetaText: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12.5,
    flex: 1,
  },
  itemFooterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    marginTop: 2,
  },
  ratingPill: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: Radii.pill,
  },
  ratingPillText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 11.5,
  },
  reqSummaryText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12,
  },
  itemRight: {
    alignItems: 'flex-end',
    gap: Spacing.sm,
  },
  scoreCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    borderWidth: 2.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  scoreVal: {
    fontFamily: FontFamilies.headingExtraBold,
    fontSize: 15,
  },
  deleteBtn: {
    padding: 4,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    gap: Spacing.sm,
  },
  emptyTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 18,
    textAlign: 'center',
  },
  emptyDesc: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13.5,
    lineHeight: 20,
    textAlign: 'center',
    maxWidth: 290,
  },
});
