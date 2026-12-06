import type { AnalysisResponse, RequirementDetail } from '@/types/api';

export function getScoreColor(score: number): string {
  if (score >= 80) return '#10B981';
  if (score >= 60) return '#F59E0B';
  if (score >= 40) return '#F97316';
  return '#EF4444';
}

export function getStatusLabel(status: RequirementDetail['status']): string {
  switch (status) {
    case 'matched':
      return 'Matched';
    case 'partial':
      return 'Partial Match';
    case 'not_evidenced':
      return 'Not Evidenced';
    default:
      return status;
  }
}

export function splitRequirements(result: AnalysisResponse) {
  const details = Array.isArray(result.requirement_details)
    ? result.requirement_details
    : [];

  const nonEligibility = details.filter(
    (item) => item.priority !== 'eligibility' && item.category !== 'eligibility'
  );

  const essential = nonEligibility.filter((item) => item.priority === 'essential');
  const desirable = nonEligibility.filter((item) => item.priority === 'desirable');

  const eligibilityFromField = Array.isArray(result.eligibility_checks)
    ? result.eligibility_checks
    : [];
  const eligibility =
    eligibilityFromField.length > 0
      ? eligibilityFromField
      : details.filter(
          (item) => item.priority === 'eligibility' || item.category === 'eligibility'
        );

  const essentialGaps = essential.filter(
    (item) => item.status === 'not_evidenced' || item.status === 'partial'
  );
  const desirableGaps = desirable.filter(
    (item) => item.status === 'not_evidenced' || item.status === 'partial'
  );
  const strengths = nonEligibility.filter((item) => item.status === 'matched');

  return {
    essential,
    desirable,
    eligibility,
    essentialGaps,
    desirableGaps,
    strengths,
  };
}
