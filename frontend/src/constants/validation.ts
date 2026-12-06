export const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB (matches backend MAX_FILE_SIZE)
export const MAX_FILE_SIZE_MB = 5;

export const SUPPORTED_EXTENSIONS = ['pdf', 'docx'] as const;

export const SUPPORTED_MIME_TYPES = [
  'application/pdf',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
] as const;

export const MIN_JD_CHARACTERS = 30;
export const MAX_JD_CHARACTERS = 15000;
export const MAX_RESUME_TEXT_CHARACTERS = 30000;

export const ANALYSIS_TIMEOUT_MS = 130000;
export const HEALTH_CHECK_TIMEOUT_MS = 45000;
export const AUTH_TIMEOUT_MS = 45000;
export const EXTRACT_TIMEOUT_MS = 45000;

export const APP_VERSION = '1.0.0';
export const DEFAULT_DEV_BACKEND_URL = 'http://192.168.220.4:8000';
export const DEFAULT_PROD_BACKEND_URL = 'https://resumeiq-ai-iaji.onrender.com';
