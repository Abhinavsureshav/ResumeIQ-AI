import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import {
  ArrowRight,
  CheckCircle2,
  FileText,
  RefreshCw,
  Trash2,
  UploadCloud,
} from 'lucide-react-native';
import React, { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import { MotionButton, SurfaceCard } from '@/components/common';
import {
  SuccessCompletionIllustration,
  UploadDocumentIllustration,
} from '@/components/illustrations';
import { MAX_FILE_SIZE_MB, SUPPORTED_MIME_TYPES } from '@/constants/validation';
import { useAppState } from '@/hooks/useAppState';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotionConfig } from '@/hooks/useMotionConfig';
import { useAppTheme } from '@/theme';
import { FontFamilies, Radii, Spacing } from '@/theme/tokens';
import { formatFileSize } from '@/utils/formatters';
import { validatePickedDocument } from '@/utils/validation';

export default function UploadResumeScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useAppTheme();
  const { draft, setResumeFile } = useAppState();
  const { notifySuccess, notifyError, selection } = useHaptics();
  const { shouldReduceMotion } = useMotionConfig();

  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPicking, setIsPicking] = useState(false);

  const selectedFile = draft.resumeFile;

  const handlePickDocument = async () => {
    if (isPicking) return;
    setErrorMessage(null);
    setIsPicking(true);

    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: [...SUPPORTED_MIME_TYPES],
        copyToCacheDirectory: true,
        multiple: false,
      });

      if (result.canceled || !result.assets || result.assets.length === 0) {
        return;
      }

      const asset = result.assets[0];
      const validated = validatePickedDocument(
        asset.name,
        asset.size,
        asset.uri,
        asset.mimeType
      );

      if (!validated.valid) {
        notifyError();
        setErrorMessage(validated.error);
        return;
      }

      notifySuccess();
      setResumeFile(validated.document);
    } catch (error) {
      notifyError();
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Unable to open document picker. Please try again.'
      );
    } finally {
      setIsPicking(false);
    }
  };

  const handleRemove = () => {
    selection();
    setErrorMessage(null);
    setResumeFile(null);
  };

  const handleContinue = () => {
    if (!selectedFile) return;
    router.push('/analyze/job-description');
  };

  return (
    <SafeAreaView
      edges={['top']}
      style={[styles.container, { backgroundColor: colors.background }]}
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: 112 + insets.bottom },
        ]}
      >
        <Animated.View
          entering={shouldReduceMotion ? undefined : FadeInDown.duration(320)}
          style={styles.headerBlock}
        >
          <View style={[styles.stepBadge, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.stepBadgeText, { color: colors.primary }]}>
              STEP 1 OF 2 · RESUME UPLOAD
            </Text>
          </View>
          <Text style={[styles.title, { color: colors.text }]}>Upload your resume</Text>
          <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
            Select a text-based PDF or Word (.docx) file up to {MAX_FILE_SIZE_MB} MB. Contact
            details are redacted before AI evaluation.
          </Text>
        </Animated.View>

        {/* Dashed Dropzone Card */}
        <Animated.View
          entering={shouldReduceMotion ? undefined : FadeInDown.delay(80).duration(340)}
        >
          <Pressable
            onPress={handlePickDocument}
            disabled={isPicking}
            accessibilityRole="button"
            accessibilityLabel={
              selectedFile
                ? `Selected resume ${selectedFile.name}. Tap to replace file`
                : 'Select PDF or DOCX resume file'
            }
            style={({ pressed }) => [
              styles.dropzone,
              {
                backgroundColor: colors.surface,
                borderColor: selectedFile ? colors.success : colors.primary,
                opacity: pressed ? 0.92 : 1,
              },
            ]}
          >
            {selectedFile ? (
              <Animated.View
                entering={shouldReduceMotion ? undefined : ZoomIn.duration(260)}
                style={styles.selectedVisual}
              >
                <SuccessCompletionIllustration size={86} />
                <Text style={[styles.readyTitle, { color: colors.success }]}>
                  Resume Ready for Matching
                </Text>
                <Text style={[styles.dropzoneHint, { color: colors.textSecondary }]}>
                  Tap anywhere here to replace with a different file
                </Text>
              </Animated.View>
            ) : (
              <View style={styles.emptyVisual}>
                <UploadDocumentIllustration size={146} />
                <Text style={[styles.dropzoneTitle, { color: colors.text }]}>
                  Tap to choose resume file
                </Text>
                <Text style={[styles.dropzoneHint, { color: colors.textSecondary }]}>
                  Supports PDF and DOCX · Max {MAX_FILE_SIZE_MB} MB
                </Text>
                <View style={[styles.browseChip, { backgroundColor: colors.primarySoft }]}>
                  <UploadCloud size={15} color={colors.primary} />
                  <Text style={[styles.browseChipText, { color: colors.primary }]}>
                    Browse Device Files
                  </Text>
                </View>
              </View>
            )}
          </Pressable>
        </Animated.View>

        {/* Validation Error */}
        {errorMessage ? (
          <Animated.View entering={shouldReduceMotion ? undefined : FadeInDown.duration(220)}>
            <SurfaceCard
              style={{
                backgroundColor: colors.errorSoft,
                borderColor: colors.error,
              }}
              padding={Spacing.md}
            >
              <Text style={[styles.errorText, { color: colors.error }]}>{errorMessage}</Text>
            </SurfaceCard>
          </Animated.View>
        ) : null}

        {/* Selected File Summary Card */}
        {selectedFile ? (
          <Animated.View entering={shouldReduceMotion ? undefined : FadeInDown.duration(260)}>
            <SurfaceCard>
              <View style={styles.fileHeader}>
                <View style={[styles.fileIconWrap, { backgroundColor: colors.primarySoft }]}>
                  <FileText size={22} color={colors.primary} />
                </View>

                <View style={styles.fileMeta}>
                  <View style={styles.fileTitleRow}>
                    <Text style={[styles.fileName, { color: colors.text }]} numberOfLines={1}>
                      {selectedFile.name}
                    </Text>
                    <CheckCircle2 size={16} color={colors.success} />
                  </View>
                  <Text style={[styles.fileSub, { color: colors.textSecondary }]}>
                    {selectedFile.extension.toUpperCase()} Document ·{' '}
                    {formatFileSize(selectedFile.size)}
                  </Text>
                </View>
              </View>

              <View style={[styles.fileActions, { borderTopColor: colors.divider }]}>
                <Pressable
                  onPress={handlePickDocument}
                  accessibilityRole="button"
                  accessibilityLabel="Replace selected resume file"
                  style={styles.fileActionBtn}
                >
                  <RefreshCw size={15} color={colors.primary} />
                  <Text style={[styles.fileActionText, { color: colors.primary }]}>
                    Replace
                  </Text>
                </Pressable>

                <View style={[styles.actionDivider, { backgroundColor: colors.divider }]} />

                <Pressable
                  onPress={handleRemove}
                  accessibilityRole="button"
                  accessibilityLabel="Remove selected resume file"
                  style={styles.fileActionBtn}
                >
                  <Trash2 size={15} color={colors.error} />
                  <Text style={[styles.fileActionText, { color: colors.error }]}>Remove</Text>
                </Pressable>
              </View>
            </SurfaceCard>
          </Animated.View>
        ) : null}

        {/* Continue CTA */}
        <View style={styles.ctaWrap}>
          <MotionButton
            label="Continue to Job Description"
            onPress={handleContinue}
            disabled={!selectedFile}
            icon={<ArrowRight size={18} color="#FFFFFF" />}
            accessibilityLabel="Continue to job description step"
          />
        </View>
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
  headerBlock: {
    gap: Spacing.sm,
  },
  stepBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: Radii.pill,
  },
  stepBadgeText: {
    fontFamily: FontFamilies.bodyBold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  title: {
    fontFamily: FontFamilies.headingExtraBold,
    fontSize: 26,
    lineHeight: 32,
  },
  subtitle: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 14,
    lineHeight: 21,
  },
  dropzone: {
    borderRadius: Radii.xl,
    borderWidth: 2,
    borderStyle: 'dashed',
    paddingVertical: Spacing.xxl,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    minHeight: 250,
  },
  emptyVisual: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  selectedVisual: {
    alignItems: 'center',
    gap: Spacing.sm,
  },
  dropzoneTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 17,
    textAlign: 'center',
  },
  readyTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 17,
    textAlign: 'center',
  },
  dropzoneHint: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13,
    textAlign: 'center',
  },
  browseChip: {
    marginTop: Spacing.sm,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.sm,
    borderRadius: Radii.pill,
  },
  browseChipText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 13,
  },
  errorText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 13,
    lineHeight: 19,
  },
  fileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  fileIconWrap: {
    width: 46,
    height: 46,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileMeta: {
    flex: 1,
    gap: 3,
  },
  fileTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  fileName: {
    fontFamily: FontFamilies.headingSemiBold,
    fontSize: 15,
    flex: 1,
  },
  fileSub: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12.5,
  },
  fileActions: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    marginTop: Spacing.lg,
    paddingTop: Spacing.md,
  },
  fileActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 40,
  },
  actionDivider: {
    width: 1,
    height: 22,
  },
  fileActionText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 13.5,
  },
  ctaWrap: {
    marginTop: Spacing.xs,
  },
});
