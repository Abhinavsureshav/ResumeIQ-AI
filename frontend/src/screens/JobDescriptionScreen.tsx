import * as DocumentPicker from 'expo-document-picker';
import { useRouter } from 'expo-router';
import {
  ArrowLeft,
  Check,
  FileText,
  RefreshCw,
  ShieldCheck,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react-native';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  AnimatedSegmentedControl,
  MotionButton,
  SurfaceCard,
} from '@/components/common';
import {
  MAX_FILE_SIZE_MB,
  MAX_JD_CHARACTERS,
  MIN_JD_CHARACTERS,
  SUPPORTED_MIME_TYPES,
} from '@/constants/validation';
import { useAppState } from '@/hooks/useAppState';
import { useHaptics } from '@/hooks/useHaptics';
import { useMotionConfig } from '@/hooks/useMotionConfig';
import { useAppTheme } from '@/theme';
import { FontFamilies, Radii, Spacing } from '@/theme/tokens';
import type { JobDescriptionMode } from '@/types/upload';
import { formatFileSize } from '@/utils/formatters';
import {
  validateJobDescriptionText,
  validatePickedDocument,
} from '@/utils/validation';

export default function JobDescriptionScreen() {
  const router = useRouter();
  const { colors } = useAppTheme();
  const {
    draft,
    setJdMode,
    setJdText,
    setJdFile,
    setAiProcessingConsent,
  } = useAppState();
  const { selection, notifySuccess, notifyError } = useHaptics();
  const { shouldReduceMotion } = useMotionConfig();

  const [fileError, setFileError] = useState<string | null>(null);
  const [isPicking, setIsPicking] = useState(false);

  const trimmedLength = draft.jdText.trim().length;
  const textValidation = validateJobDescriptionText(draft.jdText);
  const isJdValid =
    draft.jdMode === 'text' ? textValidation.valid : Boolean(draft.jdFile);

  const canAnalyze =
    Boolean(draft.resumeFile) && isJdValid && draft.aiProcessingConsent;

  const handlePickJdFile = async () => {
    if (isPicking) return;
    setFileError(null);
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
        setFileError(validated.error);
        return;
      }

      notifySuccess();
      setJdFile(validated.document);
    } catch (error) {
      notifyError();
      setFileError(
        error instanceof Error
          ? error.message
          : 'Unable to open document picker.'
      );
    } finally {
      setIsPicking(false);
    }
  };

  const handleModeChange = (mode: JobDescriptionMode) => {
    setFileError(null);
    setJdMode(mode);
  };

  const handleAnalyze = () => {
    if (!canAnalyze) return;
    router.push('/analyze/processing');
  };

  return (
    <SafeAreaView style={[styles.container, { backgroundColor: colors.background }]}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        {/* Top Navigation Header */}
        <View style={styles.topNav}>
          <Pressable
            onPress={() => {
              selection();
              router.back();
            }}
            accessibilityRole="button"
            accessibilityLabel="Go back to resume upload"
            style={[
              styles.backBtn,
              { backgroundColor: colors.surface, borderColor: colors.cardBorder },
            ]}
          >
            <ArrowLeft size={20} color={colors.text} />
          </Pressable>

          <View style={[styles.stepBadge, { backgroundColor: colors.primarySoft }]}>
            <Text style={[styles.stepBadgeText, { color: colors.primary }]}>
              STEP 2 OF 2 · TARGET ROLE
            </Text>
          </View>

          <View style={styles.backPlaceholder} />
        </View>

        <ScrollView
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.scrollContent}
        >
          <Animated.View
            entering={shouldReduceMotion ? undefined : FadeInDown.duration(300)}
            style={styles.titleBlock}
          >
            <Text style={[styles.title, { color: colors.text }]}>
              Add job description
            </Text>
            <Text style={[styles.subtitle, { color: colors.textSecondary }]}>
              Paste the role description or upload a PDF/DOCX job posting to extract requirements
              against{' '}
              <Text style={{ fontFamily: FontFamilies.bodySemiBold, color: colors.text }}>
                {draft.resumeFile?.name || 'your resume'}
              </Text>
              .
            </Text>
          </Animated.View>

          {/* Segmented Input Mode Switch */}
          <AnimatedSegmentedControl<JobDescriptionMode>
            options={[
              { value: 'text', label: 'Paste Text' },
              { value: 'file', label: 'Upload PDF / DOCX' },
            ]}
            selectedValue={draft.jdMode}
            onChange={handleModeChange}
          />

          {/* Input Area */}
          {draft.jdMode === 'text' ? (
            <SurfaceCard padding={Spacing.md}>
              <View style={styles.editorHeader}>
                <Text style={[styles.editorLabel, { color: colors.textSecondary }]}>
                  Job Description Text
                </Text>
                {draft.jdText.length > 0 ? (
                  <Pressable
                    onPress={() => {
                      selection();
                      setJdText('');
                    }}
                    accessibilityRole="button"
                    accessibilityLabel="Clear job description text"
                    style={styles.clearTextBtn}
                  >
                    <Text style={[styles.clearTextLabel, { color: colors.error }]}>Clear</Text>
                  </Pressable>
                ) : null}
              </View>

              <TextInput
                value={draft.jdText}
                onChangeText={setJdText}
                placeholder="Paste the job responsibilities, required skills, qualifications, and experience here..."
                placeholderTextColor={colors.textMuted}
                multiline
                maxLength={MAX_JD_CHARACTERS}
                textAlignVertical="top"
                accessibilityLabel="Job description text input"
                style={[
                  styles.textArea,
                  {
                    color: colors.text,
                    backgroundColor: colors.surfaceElevated,
                    borderColor:
                      trimmedLength > 0 && !textValidation.valid
                        ? colors.warning
                        : colors.cardBorder,
                  },
                ]}
              />

              <View style={styles.counterRow}>
                <Text
                  style={[
                    styles.validationHint,
                    {
                      color:
                        trimmedLength === 0
                          ? colors.textMuted
                          : textValidation.valid
                            ? colors.success
                            : colors.warning,
                    },
                  ]}
                >
                  {trimmedLength === 0
                    ? `Minimum ${MIN_JD_CHARACTERS} characters required`
                    : textValidation.valid
                      ? 'Length meets analysis requirements'
                      : textValidation.error}
                </Text>

                <Text style={[styles.charCount, { color: colors.textSecondary }]}>
                  {trimmedLength.toLocaleString()} / {MAX_JD_CHARACTERS.toLocaleString()}
                </Text>
              </View>
            </SurfaceCard>
          ) : (
            <View style={styles.fileModeBlock}>
              {!draft.jdFile ? (
                <Pressable
                  onPress={handlePickJdFile}
                  disabled={isPicking}
                  accessibilityRole="button"
                  accessibilityLabel="Pick job description PDF or DOCX file"
                  style={[
                    styles.fileDropzone,
                    {
                      backgroundColor: colors.surface,
                      borderColor: colors.primary,
                    },
                  ]}
                >
                  <View style={[styles.uploadIconCircle, { backgroundColor: colors.primarySoft }]}>
                    <UploadCloud size={26} color={colors.primary} />
                  </View>
                  <Text style={[styles.dropzoneTitle, { color: colors.text }]}>
                    Select Job Description File
                  </Text>
                  <Text style={[styles.dropzoneHint, { color: colors.textSecondary }]}>
                    PDF or DOCX · Maximum {MAX_FILE_SIZE_MB} MB
                  </Text>
                </Pressable>
              ) : (
                <SurfaceCard>
                  <View style={styles.fileRow}>
                    <View style={[styles.fileIconWrap, { backgroundColor: colors.primarySoft }]}>
                      <FileText size={22} color={colors.primary} />
                    </View>
                    <View style={styles.fileMeta}>
                      <Text style={[styles.fileName, { color: colors.text }]} numberOfLines={1}>
                        {draft.jdFile.name}
                      </Text>
                      <Text style={[styles.fileSub, { color: colors.textSecondary }]}>
                        {draft.jdFile.extension.toUpperCase()} ·{' '}
                        {formatFileSize(draft.jdFile.size)}
                      </Text>
                    </View>
                  </View>

                  <View style={[styles.fileActions, { borderTopColor: colors.divider }]}>
                    <Pressable
                      onPress={handlePickJdFile}
                      accessibilityRole="button"
                      accessibilityLabel="Replace job description file"
                      style={styles.fileActionBtn}
                    >
                      <RefreshCw size={15} color={colors.primary} />
                      <Text style={[styles.fileActionText, { color: colors.primary }]}>
                        Replace
                      </Text>
                    </Pressable>

                    <View style={[styles.actionDivider, { backgroundColor: colors.divider }]} />

                    <Pressable
                      onPress={() => {
                        selection();
                        setJdFile(null);
                      }}
                      accessibilityRole="button"
                      accessibilityLabel="Clear job description file"
                      style={styles.fileActionBtn}
                    >
                      <Trash2 size={15} color={colors.error} />
                      <Text style={[styles.fileActionText, { color: colors.error }]}>Clear</Text>
                    </Pressable>
                  </View>
                </SurfaceCard>
              )}

              {fileError ? (
                <SurfaceCard
                  style={{
                    backgroundColor: colors.errorSoft,
                    borderColor: colors.error,
                  }}
                  padding={Spacing.md}
                >
                  <Text style={[styles.errorText, { color: colors.error }]}>{fileError}</Text>
                </SurfaceCard>
              ) : null}
            </View>
          )}

          {/* Explicit AI Processing Consent (never preselected) */}
          <Pressable
            onPress={() => {
              selection();
              setAiProcessingConsent(!draft.aiProcessingConsent);
            }}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: draft.aiProcessingConsent }}
            accessibilityLabel="Consent to external AI processing of resume and job description"
          >
            <SurfaceCard
              style={{
                borderColor: draft.aiProcessingConsent ? colors.primary : colors.cardBorder,
              }}
              padding={Spacing.lg}
            >
              <View style={styles.consentRow}>
                <View
                  style={[
                    styles.checkbox,
                    {
                      borderColor: draft.aiProcessingConsent
                        ? colors.primary
                        : colors.textMuted,
                      backgroundColor: draft.aiProcessingConsent
                        ? colors.primary
                        : 'transparent',
                    },
                  ]}
                >
                  {draft.aiProcessingConsent ? (
                    <Check size={14} color="#FFFFFF" strokeWidth={3} />
                  ) : null}
                </View>

                <View style={styles.consentCopy}>
                  <View style={styles.consentHeaderRow}>
                    <ShieldCheck size={15} color={colors.primary} />
                    <Text style={[styles.consentTitle, { color: colors.text }]}>
                      External AI Processing Consent
                    </Text>
                  </View>
                  <Text style={[styles.consentText, { color: colors.textSecondary }]}>
                    I explicitly consent to sending my uploaded resume and job description content
                    to the backend and an external AI service for structured requirement analysis.
                    Email addresses, phone numbers, and profile links are redacted before AI
                    evaluation.
                  </Text>
                </View>
              </View>
            </SurfaceCard>
          </Pressable>

          <MotionButton
            label="Analyze Resume"
            onPress={handleAnalyze}
            disabled={!canAnalyze}
            icon={<Sparkles size={18} color="#FFFFFF" />}
            accessibilityLabel="Submit resume and job description for AI analysis"
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  topNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
  },
  backBtn: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  backPlaceholder: {
    width: 44,
  },
  stepBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: Radii.pill,
  },
  stepBadgeText: {
    fontFamily: FontFamilies.bodyBold,
    fontSize: 11,
    letterSpacing: 0.9,
  },
  scrollContent: {
    paddingHorizontal: Spacing.xl,
    paddingTop: Spacing.sm,
    paddingBottom: Spacing.xxxl,
    gap: Spacing.lg,
  },
  titleBlock: {
    gap: Spacing.xs,
  },
  title: {
    fontFamily: FontFamilies.headingExtraBold,
    fontSize: 25,
    lineHeight: 31,
  },
  subtitle: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
  },
  editorHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: Spacing.sm,
  },
  editorLabel: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 13,
  },
  clearTextBtn: {
    minHeight: 32,
    paddingHorizontal: 8,
    justifyContent: 'center',
  },
  clearTextLabel: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 12.5,
  },
  textArea: {
    minHeight: 190,
    maxHeight: 280,
    borderRadius: Radii.md,
    borderWidth: 1,
    padding: Spacing.md,
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 14,
    lineHeight: 21,
  },
  counterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginTop: Spacing.sm,
    gap: Spacing.sm,
  },
  validationHint: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12,
    flex: 1,
  },
  charCount: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12,
  },
  fileModeBlock: {
    gap: Spacing.md,
  },
  fileDropzone: {
    borderRadius: Radii.lg,
    borderWidth: 2,
    borderStyle: 'dashed',
    paddingVertical: Spacing.xxxl,
    paddingHorizontal: Spacing.xl,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.sm,
  },
  uploadIconCircle: {
    width: 56,
    height: 56,
    borderRadius: 28,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: Spacing.xs,
  },
  dropzoneTitle: {
    fontFamily: FontFamilies.headingBold,
    fontSize: 16,
  },
  dropzoneHint: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 13,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  fileIconWrap: {
    width: 44,
    height: 44,
    borderRadius: Radii.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileMeta: {
    flex: 1,
    gap: 2,
  },
  fileName: {
    fontFamily: FontFamilies.headingSemiBold,
    fontSize: 14.5,
  },
  fileSub: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12.5,
  },
  fileActions: {
    flexDirection: 'row',
    alignItems: 'center',
    borderTopWidth: 1,
    marginTop: Spacing.md,
    paddingTop: Spacing.md,
  },
  fileActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    minHeight: 38,
  },
  actionDivider: {
    width: 1,
    height: 20,
  },
  fileActionText: {
    fontFamily: FontFamilies.bodySemiBold,
    fontSize: 13.5,
  },
  errorText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 13,
  },
  consentRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: 7,
    borderWidth: 2,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  consentCopy: {
    flex: 1,
    gap: 5,
  },
  consentHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  consentTitle: {
    fontFamily: FontFamilies.headingSemiBold,
    fontSize: 14,
  },
  consentText: {
    fontFamily: FontFamilies.bodyRegular,
    fontSize: 12.5,
    lineHeight: 19,
  },
  apiWarningText: {
    fontFamily: FontFamilies.bodyMedium,
    fontSize: 12.5,
    lineHeight: 18,
  },
});
