import type { AnalysisResponse } from './api';

export interface AnalysisHistoryItem {
  id: string;
  createdAt: string;
  filename: string;
  wordCount: number;
  jobTitle: string;
  atsScore: number;
  rating: string;
  summary: string;
  earnedPoints: number;
  totalPoints: number;
  totalRequirements: number;
  matchedCount: number;
  partialCount: number;
  missingCount: number;
  eligibilityCount: number;
  consentRecordedAt: string;
  result: AnalysisResponse;
}

export type HistorySortOption = 'newest' | 'score_desc' | 'job_title';
