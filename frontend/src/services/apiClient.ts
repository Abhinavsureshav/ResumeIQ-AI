import {
  ANALYSIS_TIMEOUT_MS,
  AUTH_TIMEOUT_MS,
  EXTRACT_TIMEOUT_MS,
  HEALTH_CHECK_TIMEOUT_MS,
} from '@/constants/validation';
import { authService } from '@/services/authService';
import type {
  AnalysisResponse,
  AppApiErrorData,
  AuthSessionResponse,
  ExtractResponse,
  HealthResponse,
} from '@/types/api';
import type { PickedDocument } from '@/types/upload';
import { normalizeBaseUrl } from '@/utils/validation';

export class AppApiError extends Error {
  readonly data: AppApiErrorData;

  constructor(data: AppApiErrorData) {
    super(data.message);
    this.name = 'AppApiError';
    this.data = data;
  }
}

interface AnalyzeRequestParams {
  baseUrl: string;
  resumeFile: PickedDocument;
  jobDescriptionText?: string;
  jdFile?: PickedDocument | null;
  consent: boolean;
  signal?: AbortSignal;
}

function appendFileToFormData(formData: FormData, fieldName: string, doc: PickedDocument) {
  // React Native FormData expects { uri, name, type }
  formData.append(fieldName, {
    uri: doc.uri,
    name: doc.name,
    type: doc.mimeType,
  } as unknown as Blob);
}

function extractErrorDetail(payload: unknown): string | undefined {
  if (!payload || typeof payload !== 'object') return undefined;
  const record = payload as Record<string, unknown>;
  if (typeof record.detail === 'string') return record.detail;
  if (typeof record.error === 'string') return record.error;
  if (typeof record.message === 'string') return record.message;
  if (Array.isArray(record.detail) && record.detail.length > 0) {
    const first = record.detail[0] as Record<string, unknown>;
    if (first && typeof first.msg === 'string') return first.msg;
  }
  return undefined;
}

function mapHttpError(statusCode: number, detail?: string): AppApiError {
  switch (statusCode) {
    case 400:
      return new AppApiError({
        code: 'BAD_REQUEST',
        statusCode,
        title: 'Invalid Input',
        message:
          detail ||
          'Please verify your resume file, job description length (30–15,000 characters), and AI consent.',
        detail,
        retryable: false,
      });
    case 401:
      return new AppApiError({
        code: 'UNAUTHORIZED',
        statusCode,
        title: 'Session Expired or Unauthorized',
        message:
          detail ||
          'Your session expired or credentials were rejected. Start a new guest session or sign in under Settings.',
        detail,
        retryable: true,
        requiresAuthConfig: true,
      });
    case 409:
      return new AppApiError({
        code: 'BAD_REQUEST',
        statusCode,
        title: 'Account Already Exists',
        message: detail || 'An account with this email address already exists.',
        detail,
        retryable: false,
      });
    case 413:
      return new AppApiError({
        code: 'PAYLOAD_TOO_LARGE',
        statusCode,
        title: 'File Too Large',
        message: detail || 'The uploaded document exceeds the maximum 5 MB file size limit.',
        detail,
        retryable: false,
      });
    case 422:
      return new AppApiError({
        code: 'UNPROCESSABLE_ENTITY',
        statusCode,
        title: 'Unreadable Document',
        message:
          detail ||
          'We could not extract readable text from this document. Try exporting a clean text-based PDF or DOCX.',
        detail,
        retryable: false,
      });
    case 429:
      return new AppApiError({
        code: 'RATE_LIMITED',
        statusCode,
        title: 'Rate Limit Reached',
        message:
          detail ||
          'Too many analysis requests right now. Please wait a minute before trying again.',
        detail,
        retryable: true,
      });
    case 502:
      return new AppApiError({
        code: 'BAD_GATEWAY',
        statusCode,
        title: 'AI Service Error',
        message:
          detail ||
          'The upstream AI evaluation service returned an unexpected response. Please try again shortly.',
        detail,
        retryable: true,
      });
    case 503:
      return new AppApiError({
        code: 'SERVICE_UNAVAILABLE',
        statusCode,
        title: 'Service Unavailable',
        message:
          detail ||
          'The backend or AI service is currently unavailable or not configured.',
        detail,
        retryable: true,
      });
    case 500:
    default:
      return new AppApiError({
        code: 'SERVER_ERROR',
        statusCode,
        title: 'Analysis Failed',
        message:
          detail ||
          'An unexpected server error occurred while analyzing your resume. Please try again.',
        detail,
        retryable: true,
      });
  }
}

async function fetchWithTimeout(
  url: string,
  init: RequestInit,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => controller.abort();
  if (externalSignal) {
    if (externalSignal.aborted) {
      throw new AppApiError({
        code: 'CANCELLED',
        title: 'Analysis Cancelled',
        message: 'The request was cancelled before completion.',
        retryable: true,
      });
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, timeoutMs);

  try {
    return await fetch(url, {
      ...init,
      signal: controller.signal,
    });
  } catch (error) {
    if (timedOut) {
      throw new AppApiError({
        code: 'TIMEOUT',
        title: 'Request Timed Out',
        message:
          'The server took too long to respond. Verify your connection and try again.',
        detail: `Timed out calling ${url} after ${Math.round(timeoutMs / 1000)}s`,
        retryable: true,
      });
    }
    if (externalSignal?.aborted || (error instanceof Error && error.name === 'AbortError')) {
      throw new AppApiError({
        code: 'CANCELLED',
        title: 'Request Cancelled',
        message: 'You cancelled the active request.',
        retryable: true,
      });
    }
    throw new AppApiError({
      code: 'NETWORK_ERROR',
      title: 'Connection Failed',
      message: `Could not reach ${url}. Check your backend URL in Settings, ensure uvicorn is running with --host 0.0.0.0, and check local network/firewall access.`,
      detail: error instanceof Error ? error.message : String(error),
      retryable: true,
    });
  } finally {
    clearTimeout(timer);
    externalSignal?.removeEventListener('abort', onExternalAbort);
  }
}

async function parseJsonSafe(response: Response): Promise<unknown> {
  const text = await response.text();
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { detail: text };
  }
}

async function parseTextSafe(text: string): Promise<unknown> {
  if (!text) return null;
  try {
    return JSON.parse(text);
  } catch {
    return { detail: text };
  }
}

function uploadMultipartWithTimeout(
  url: string,
  formData: FormData,
  headers: Record<string, string>,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<{ status: number; responseText: string }> {
  return new Promise((resolve, reject) => {
    if (externalSignal?.aborted) {
      reject(
        new AppApiError({
          code: 'CANCELLED',
          title: 'Analysis Cancelled',
          message: 'The request was cancelled before completion.',
          retryable: true,
        })
      );
      return;
    }

    const xhr = new XMLHttpRequest();
    let settled = false;

    const cleanup = () => {
      externalSignal?.removeEventListener('abort', onExternalAbort);
    };

    const onExternalAbort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      xhr.abort();
      reject(
        new AppApiError({
          code: 'CANCELLED',
          title: 'Request Cancelled',
          message: 'You cancelled the active request.',
          retryable: true,
        })
      );
    };

    externalSignal?.addEventListener('abort', onExternalAbort, { once: true });

    xhr.open('POST', url);
    xhr.timeout = timeoutMs;
    Object.entries(headers).forEach(([key, value]) => {
      if (value) {
        xhr.setRequestHeader(key, value);
      }
    });

    xhr.onload = () => {
      if (settled) return;
      settled = true;
      cleanup();
      if (xhr.status === 0) {
        reject(
          new AppApiError({
            code: 'NETWORK_ERROR',
            title: 'Connection Failed',
            message: `Could not reach ${url}. Check your backend URL in Settings, ensure uvicorn is running with --host 0.0.0.0, and check local network/firewall access.`,
            detail: 'Empty network status (HTTP 0)',
            retryable: true,
          })
        );
        return;
      }
      resolve({
        status: xhr.status,
        responseText: typeof xhr.responseText === 'string' ? xhr.responseText : '',
      });
    };

    xhr.ontimeout = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new AppApiError({
          code: 'TIMEOUT',
          title: 'Request Timed Out',
          message:
            'The server took too long to respond. Verify your connection and try again.',
          detail: `Timed out uploading to ${url} after ${Math.round(timeoutMs / 1000)}s`,
          retryable: true,
        })
      );
    };

    xhr.onerror = () => {
      if (settled) return;
      settled = true;
      cleanup();
      const statusHint = xhr.status ? `HTTP ${xhr.status}` : 'Network request failed';
      reject(
        new AppApiError({
          code: 'NETWORK_ERROR',
          title: 'Connection Failed',
          message: `Could not reach ${url}. Check your backend URL in Settings, ensure uvicorn is running with --host 0.0.0.0, and check local network/firewall access.`,
          detail: statusHint,
          retryable: true,
        })
      );
    };

    xhr.onabort = () => {
      if (settled) return;
      settled = true;
      cleanup();
      reject(
        new AppApiError({
          code: 'CANCELLED',
          title: 'Request Cancelled',
          message: 'You cancelled the active request.',
          retryable: true,
        })
      );
    };

    xhr.send(formData);
  });
}

export async function checkBackendHealth(
  baseUrl: string,
  signal?: AbortSignal
): Promise<HealthResponse> {
  const endpoint = `${normalizeBaseUrl(baseUrl)}/health`;
  const response = await fetchWithTimeout(
    endpoint,
    {
      method: 'GET',
      headers: {
        Accept: 'application/json',
      },
    },
    HEALTH_CHECK_TIMEOUT_MS,
    signal
  );

  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw mapHttpError(response.status, extractErrorDetail(payload));
  }
  return (payload as HealthResponse) || { status: 'healthy' };
}

export async function startGuestSession(
  baseUrl: string,
  signal?: AbortSignal
): Promise<AuthSessionResponse> {
  const endpoint = `${normalizeBaseUrl(baseUrl)}/auth/guest`;
  const response = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: '{}',
    },
    AUTH_TIMEOUT_MS,
    signal
  );

  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw mapHttpError(response.status, extractErrorDetail(payload));
  }
  const sessionResp = payload as AuthSessionResponse;
  await authService.setSession(sessionResp);
  return sessionResp;
}

export async function registerUserAccount(
  baseUrl: string,
  params: { name: string; email: string; password: string },
  signal?: AbortSignal
): Promise<AuthSessionResponse> {
  const endpoint = `${normalizeBaseUrl(baseUrl)}/auth/register`;
  const response = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
    },
    HEALTH_CHECK_TIMEOUT_MS,
    signal
  );

  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw mapHttpError(response.status, extractErrorDetail(payload));
  }
  const sessionResp = payload as AuthSessionResponse;
  await authService.setSession(sessionResp);
  return sessionResp;
}

export async function loginUserAccount(
  baseUrl: string,
  params: { email: string; password: string },
  signal?: AbortSignal
): Promise<AuthSessionResponse> {
  const endpoint = `${normalizeBaseUrl(baseUrl)}/auth/login`;
  const response = await fetchWithTimeout(
    endpoint,
    {
      method: 'POST',
      headers: {
        Accept: 'application/json',
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(params),
    },
    HEALTH_CHECK_TIMEOUT_MS,
    signal
  );

  const payload = await parseJsonSafe(response);
  if (!response.ok) {
    throw mapHttpError(response.status, extractErrorDetail(payload));
  }
  const sessionResp = payload as AuthSessionResponse;
  await authService.setSession(sessionResp);
  return sessionResp;
}

export async function ensureAuthenticated(
  baseUrl: string,
  signal?: AbortSignal
): Promise<Record<string, string>> {
  const existingHeaders = await authService.getAuthHeaders();
  if (Object.keys(existingHeaders).length > 0) {
    return existingHeaders;
  }
  await startGuestSession(baseUrl, signal);
  return await authService.getAuthHeaders();
}

export async function extractResumeText(
  baseUrl: string,
  file: PickedDocument,
  signal?: AbortSignal
): Promise<ExtractResponse> {
  const endpoint = `${normalizeBaseUrl(baseUrl)}/extract`;
  const authHeaders = await ensureAuthenticated(baseUrl, signal);

  const formData = new FormData();
  appendFileToFormData(formData, 'file', file);

  const response = await uploadMultipartWithTimeout(
    endpoint,
    formData,
    {
      Accept: 'application/json',
      ...authHeaders,
    },
    EXTRACT_TIMEOUT_MS,
    signal
  );

  const payload = await parseTextSafe(response.responseText);
  if (response.status < 200 || response.status >= 300) {
    throw mapHttpError(response.status, extractErrorDetail(payload));
  }
  return payload as ExtractResponse;
}

/**
 * Submits a resume and job description to POST /analyze.
 * Never retries automatically to avoid duplicate expensive AI calls or rate-limit burn.
 */
export async function analyzeResume(
  params: AnalyzeRequestParams
): Promise<AnalysisResponse> {
  const endpoint = `${normalizeBaseUrl(params.baseUrl)}/analyze`;
  const authHeaders = await ensureAuthenticated(params.baseUrl, params.signal);

  const formData = new FormData();
  appendFileToFormData(formData, 'file', params.resumeFile);
  formData.append('consent', params.consent ? 'true' : 'false');

  if (params.jdFile) {
    appendFileToFormData(formData, 'jd_file', params.jdFile);
    formData.append('job_description', '');
  } else {
    formData.append('job_description', (params.jobDescriptionText || '').trim());
  }

  const response = await uploadMultipartWithTimeout(
    endpoint,
    formData,
    {
      Accept: 'application/json',
      ...authHeaders,
    },
    ANALYSIS_TIMEOUT_MS,
    params.signal
  );

  const payload = await parseTextSafe(response.responseText);
  if (response.status < 200 || response.status >= 300) {
    throw mapHttpError(response.status, extractErrorDetail(payload));
  }

  const data = payload as AnalysisResponse;
  return {
    ...data,
    matched_requirements: Array.isArray(data.matched_requirements)
      ? data.matched_requirements
      : [],
    partial_requirements: Array.isArray(data.partial_requirements)
      ? data.partial_requirements
      : [],
    missing_requirements: Array.isArray(data.missing_requirements)
      ? data.missing_requirements
      : [],
    eligibility_checks: Array.isArray(data.eligibility_checks)
      ? data.eligibility_checks
      : [],
    requirement_details: Array.isArray(data.requirement_details)
      ? data.requirement_details
      : [],
    recommendations: Array.isArray(data.recommendations) ? data.recommendations : [],
    summary: typeof data.summary === 'string' ? data.summary : '',
  };
}
