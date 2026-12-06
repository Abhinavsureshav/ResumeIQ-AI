export type RequirementCategory =
  | 'technical'
  | 'experience'
  | 'education'
  | 'soft_skill'
  | 'eligibility';

export type RequirementPriority = 'essential' | 'desirable' | 'eligibility';

export type RequirementStatus = 'matched' | 'partial' | 'not_evidenced';

export type MatchRating =
  | 'Strong Match'
  | 'Moderate Match'
  | 'Weak Match'
  | 'Poor Match'
  | string;

export interface RequirementDetail {
  name: string;
  category: RequirementCategory;
  priority: RequirementPriority;
  status: RequirementStatus;
  evidence: string;
  reason: string;
}

export interface FormatAnalysis {
  format_score: number;
  detected_sections: string[];
  missing_sections: string[];
}

export interface AnalysisResponse {
  status: 'success' | string;
  filename: string;
  word_count: number;
  ats_score: number;
  rating: MatchRating;
  job_title: string;
  total_requirements: number;
  matched_requirements: string[];
  partial_requirements: string[];
  missing_requirements: string[];
  eligibility_checks: RequirementDetail[];
  requirement_details: RequirementDetail[];
  earned_points: number;
  total_points: number;
  recommendations: string[];
  summary: string;
  scoring_method: string;
  format_analysis?: FormatAnalysis;
}

export interface ExtractResponse {
  filename: string;
  status: string;
  word_count: number;
  extracted_text: string;
}

export interface HealthResponse {
  status: string;
}

export type AuthUserRole = 'user' | 'guest' | 'developer';

export interface AuthUser {
  id: string;
  name: string;
  email: string | null;
  role: AuthUserRole;
}

export interface AuthSessionResponse {
  status: string;
  token_type: 'bearer' | string;
  access_token: string;
  expires_in: number;
  user: AuthUser;
}

export type ApiErrorCode =
  | 'BAD_REQUEST'
  | 'UNAUTHORIZED'
  | 'PAYLOAD_TOO_LARGE'
  | 'UNPROCESSABLE_ENTITY'
  | 'RATE_LIMITED'
  | 'SERVER_ERROR'
  | 'BAD_GATEWAY'
  | 'SERVICE_UNAVAILABLE'
  | 'TIMEOUT'
  | 'NETWORK_ERROR'
  | 'CANCELLED'
  | 'UNKNOWN';

export interface AppApiErrorData {
  code: ApiErrorCode;
  statusCode?: number;
  title: string;
  message: string;
  detail?: string;
  retryable: boolean;
  requiresAuthConfig?: boolean;
}
