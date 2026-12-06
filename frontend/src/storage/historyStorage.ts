import AsyncStorage from '@react-native-async-storage/async-storage';

import type { AnalysisResponse } from '@/types/api';
import type { AnalysisHistoryItem, HistorySortOption } from '@/types/history';

const HISTORY_STORAGE_KEY = 'resumeiq.analysis_history.v1';
const MAX_HISTORY_ITEMS = 50;

export async function loadHistory(): Promise<AnalysisHistoryItem[]> {
  try {
    const raw = await AsyncStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed as AnalysisHistoryItem[];
  } catch {
    return [];
  }
}

export async function saveHistoryList(items: AnalysisHistoryItem[]): Promise<void> {
  const trimmed = items.slice(0, MAX_HISTORY_ITEMS);
  await AsyncStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(trimmed));
}

export function createHistoryItem(
  result: AnalysisResponse,
  consentGranted: boolean
): AnalysisHistoryItem {
  const now = new Date().toISOString();
  const id = `ana_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

  return {
    id,
    createdAt: now,
    filename: result.filename || 'Resume document',
    wordCount: typeof result.word_count === 'number' ? result.word_count : 0,
    jobTitle: result.job_title?.trim() || 'Target Role',
    atsScore: typeof result.ats_score === 'number' ? result.ats_score : 0,
    rating: result.rating || 'Evaluated',
    summary: result.summary || '',
    earnedPoints: typeof result.earned_points === 'number' ? result.earned_points : 0,
    totalPoints: typeof result.total_points === 'number' ? result.total_points : 0,
    totalRequirements:
      typeof result.total_requirements === 'number' ? result.total_requirements : 0,
    matchedCount: Array.isArray(result.matched_requirements)
      ? result.matched_requirements.length
      : 0,
    partialCount: Array.isArray(result.partial_requirements)
      ? result.partial_requirements.length
      : 0,
    missingCount: Array.isArray(result.missing_requirements)
      ? result.missing_requirements.length
      : 0,
    eligibilityCount: Array.isArray(result.eligibility_checks)
      ? result.eligibility_checks.length
      : 0,
    consentRecordedAt: consentGranted ? now : '',
    result,
  };
}

export async function appendHistoryItem(
  item: AnalysisHistoryItem,
  hasConsent: boolean
): Promise<AnalysisHistoryItem[]> {
  if (!hasConsent) {
    throw new Error('Explicit user consent is required to store analysis history locally.');
  }
  const current = await loadHistory();
  const deduped = current.filter((existing) => existing.id !== item.id);
  const next = [item, ...deduped].slice(0, MAX_HISTORY_ITEMS);
  await saveHistoryList(next);
  return next;
}

export async function deleteHistoryItem(id: string): Promise<AnalysisHistoryItem[]> {
  const current = await loadHistory();
  const next = current.filter((item) => item.id !== id);
  await saveHistoryList(next);
  return next;
}

export async function clearHistory(): Promise<void> {
  await AsyncStorage.removeItem(HISTORY_STORAGE_KEY);
}

export function filterAndSortHistory(
  items: AnalysisHistoryItem[],
  query: string,
  sortBy: HistorySortOption
): AnalysisHistoryItem[] {
  const q = query.trim().toLowerCase();
  const filtered = q
    ? items.filter(
        (item) =>
          item.jobTitle.toLowerCase().includes(q) ||
          item.filename.toLowerCase().includes(q) ||
          item.rating.toLowerCase().includes(q)
      )
    : [...items];

  switch (sortBy) {
    case 'score_desc':
      return filtered.sort((a, b) => b.atsScore - a.atsScore);
    case 'job_title':
      return filtered.sort((a, b) => a.jobTitle.localeCompare(b.jobTitle));
    case 'newest':
    default:
      return filtered.sort(
        (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
      );
  }
}
