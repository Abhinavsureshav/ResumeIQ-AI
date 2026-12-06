import {
  MAX_FILE_SIZE_BYTES,
  MAX_FILE_SIZE_MB,
  MAX_JD_CHARACTERS,
  MIN_JD_CHARACTERS,
} from '@/constants/validation';
import type { PickedDocument, SupportedExtension } from '@/types/upload';

export interface ValidationResult {
  valid: boolean;
  error?: string;
}

export function extractSupportedExtension(filename: string): SupportedExtension | null {
  const lower = filename.trim().toLowerCase();
  if (lower.endsWith('.pdf')) return 'pdf';
  if (lower.endsWith('.docx')) return 'docx';
  return null;
}

export function validatePickedDocument(
  name: string,
  size: number | null | undefined,
  uri: string,
  mimeType?: string
): { valid: true; document: PickedDocument } | { valid: false; error: string } {
  const extension = extractSupportedExtension(name);
  if (!extension) {
    return {
      valid: false,
      error: 'Only PDF (.pdf) and Word (.docx) documents are supported.',
    };
  }

  if (typeof size === 'number' && size > MAX_FILE_SIZE_BYTES) {
    return {
      valid: false,
      error: `File exceeds the ${MAX_FILE_SIZE_MB} MB limit. Please select a smaller document.`,
    };
  }

  if (!uri) {
    return {
      valid: false,
      error: 'Selected file path could not be accessed.',
    };
  }

  const resolvedMime =
    mimeType && mimeType.trim().length > 0
      ? mimeType
      : extension === 'pdf'
        ? 'application/pdf'
        : 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';

  return {
    valid: true,
    document: {
      uri,
      name,
      size: typeof size === 'number' ? size : null,
      mimeType: resolvedMime,
      extension,
    },
  };
}

export function validateJobDescriptionText(text: string): ValidationResult {
  const trimmed = text.trim();
  if (trimmed.length === 0) {
    return {
      valid: false,
      error: 'Enter a job description to compare against your resume.',
    };
  }
  if (trimmed.length < MIN_JD_CHARACTERS) {
    return {
      valid: false,
      error: `Job description must be at least ${MIN_JD_CHARACTERS} characters (${trimmed.length}/${MIN_JD_CHARACTERS}).`,
    };
  }
  if (trimmed.length > MAX_JD_CHARACTERS) {
    return {
      valid: false,
      error: `Job description exceeds the ${MAX_JD_CHARACTERS.toLocaleString()} character limit.`,
    };
  }
  return { valid: true };
}

export function validateBackendUrl(url: string): ValidationResult {
  const trimmed = url.trim();
  if (!trimmed) {
    return { valid: false, error: 'Backend URL cannot be empty.' };
  }
  if (!/^https?:\/\/.+/i.test(trimmed)) {
    return {
      valid: false,
      error: 'URL must start with http:// or https://',
    };
  }
  try {
    new URL(trimmed);
    return { valid: true };
  } catch {
    return { valid: false, error: 'Please enter a valid URL.' };
  }
}

export function normalizeBaseUrl(url: string): string {
  return url.trim().replace(/\/+$/, '');
}
