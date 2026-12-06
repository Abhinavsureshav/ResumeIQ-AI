import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';

import type { AnalysisResponse, RequirementDetail } from '@/types/api';
import { splitRequirements } from '@/utils/analysisHelpers';
import {
  formatAnalysisDateTime,
  formatCategoryLabel,
  formatSectionLabel,
} from '@/utils/formatters';

function escapeHtml(text: string | undefined | null): string {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function getStatusBadge(status: RequirementDetail['status']): string {
  switch (status) {
    case 'matched':
      return '<span class="badge badge-green">Matched</span>';
    case 'partial':
      return '<span class="badge badge-amber">Partial</span>';
    case 'not_evidenced':
    default:
      return '<span class="badge badge-red">Not Evidenced</span>';
  }
}

function renderRequirementRows(items: RequirementDetail[]): string {
  if (items.length === 0) {
    return '<p class="muted">No requirements in this category.</p>';
  }
  return items
    .map(
      (req) => `
      <div class="req-card">
        <div class="req-header">
          <div>
            <div class="req-name">${escapeHtml(req.name)}</div>
            <div class="req-meta">${escapeHtml(formatCategoryLabel(req.category))} · ${escapeHtml(req.priority)}</div>
          </div>
          ${getStatusBadge(req.status)}
        </div>
        ${
          req.evidence
            ? `<div class="evidence"><strong>Resume Evidence:</strong> &ldquo;${escapeHtml(req.evidence)}&rdquo;</div>`
            : ''
        }
        ${
          req.reason
            ? `<div class="reason">${escapeHtml(req.reason)}</div>`
            : ''
        }
      </div>
    `
    )
    .join('');
}

export function buildReportHtml(
  result: AnalysisResponse,
  createdAtIso?: string
): string {
  const { essential, desirable, eligibility, essentialGaps, desirableGaps } =
    splitRequirements(result);
  const generatedAt = formatAnalysisDateTime(createdAtIso || new Date().toISOString());
  const format = result.format_analysis;
  const recommendations = result.recommendations || [];
  const summaryText = result.summary?.trim()
    ? escapeHtml(result.summary)
    : 'No executive summary was returned for this evaluation.';

  return `
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <style>
    * { box-sizing: border-box; }
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;
      color: #0F172A;
      background: #FFFFFF;
      margin: 0;
      padding: 28px;
      line-height: 1.5;
      font-size: 12px;
    }
    .header {
      background: linear-gradient(135deg, #0F172A 0%, #312E81 60%, #6C4DFF 100%);
      color: #FFFFFF;
      padding: 22px 24px;
      border-radius: 16px;
      margin-bottom: 20px;
    }
    .brand { font-size: 11px; text-transform: uppercase; letter-spacing: 1.4px; color: #C4B5FD; font-weight: 700; }
    .job-title { font-size: 22px; font-weight: 800; margin: 6px 0 4px 0; }
    .sub-meta { font-size: 11px; color: #E2E8F0; }
    .score-grid {
      display: flex;
      gap: 12px;
      margin-bottom: 20px;
    }
    .stat-box {
      flex: 1;
      border: 1px solid #E2E8F0;
      background: #F8FAFC;
      border-radius: 12px;
      padding: 14px;
    }
    .stat-label { font-size: 10px; text-transform: uppercase; color: #64748B; font-weight: 700; letter-spacing: 0.6px; }
    .stat-value { font-size: 22px; font-weight: 800; color: #6C4DFF; margin-top: 4px; }
    .stat-sub { font-size: 11px; color: #475569; margin-top: 2px; }
    h2 {
      font-size: 14px;
      font-weight: 700;
      color: #0F172A;
      border-bottom: 1px solid #E2E8F0;
      padding-bottom: 6px;
      margin: 20px 0 10px 0;
    }
    .summary-box {
      background: #F8FAFC;
      border-left: 4px solid #6C4DFF;
      padding: 12px 14px;
      border-radius: 8px;
      color: #334155;
    }
    .req-card {
      border: 1px solid #E2E8F0;
      border-radius: 10px;
      padding: 10px 12px;
      margin-bottom: 8px;
      page-break-inside: avoid;
    }
    .req-header { display: flex; justify-content: space-between; align-items: flex-start; gap: 8px; }
    .req-name { font-weight: 700; font-size: 12.5px; color: #0F172A; }
    .req-meta { font-size: 10.5px; color: #64748B; text-transform: capitalize; margin-top: 2px; }
    .evidence {
      margin-top: 6px;
      padding: 6px 8px;
      background: #F1F5F9;
      border-radius: 6px;
      font-size: 11px;
      color: #1E293B;
    }
    .reason { margin-top: 5px; font-size: 11px; color: #475569; }
    .badge {
      display: inline-block;
      padding: 3px 8px;
      border-radius: 999px;
      font-size: 10px;
      font-weight: 700;
      white-space: nowrap;
    }
    .badge-green { background: #D1FAE5; color: #065F46; }
    .badge-amber { background: #FEF3C7; color: #92400E; }
    .badge-red { background: #FEE2E2; color: #991B1B; }
    ul { margin: 6px 0 0 18px; padding: 0; }
    li { margin-bottom: 6px; color: #334155; }
    .pill-row { display: flex; flex-wrap: wrap; gap: 6px; margin-top: 6px; }
    .pill {
      padding: 3px 9px;
      border-radius: 999px;
      font-size: 10.5px;
      background: #EDE9FE;
      color: #5B21B6;
      font-weight: 600;
    }
    .pill-missing { background: #F1F5F9; color: #64748B; }
    .disclaimer {
      margin-top: 24px;
      padding: 12px 14px;
      background: #FFFBEB;
      border: 1px solid #FDE68A;
      border-radius: 10px;
      font-size: 10.5px;
      color: #78350F;
    }
    .muted { color: #64748B; font-style: italic; }
  </style>
</head>
<body>
  <div class="header">
    <div class="brand">ResumeIQ AI · Career Intelligence Report</div>
    <div class="job-title">${escapeHtml(result.job_title || 'Target Role Evaluation')}</div>
    <div class="sub-meta">Resume: ${escapeHtml(result.filename)} · ${result.word_count} words · Generated ${escapeHtml(generatedAt)}</div>
  </div>

  <div class="score-grid">
    <div class="stat-box">
      <div class="stat-label">Estimated Match Score</div>
      <div class="stat-value">${Math.round(result.ats_score)}%</div>
      <div class="stat-sub">${escapeHtml(result.rating)} (${result.earned_points}/${result.total_points} weighted pts)</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Requirement Breakdown</div>
      <div class="stat-value" style="font-size:16px; color:#0F172A;">
        ${result.matched_requirements.length} Matched · ${result.partial_requirements.length} Partial · ${result.missing_requirements.length} Not Evidenced
      </div>
      <div class="stat-sub">${result.total_requirements} total requirements extracted</div>
    </div>
    <div class="stat-box">
      <div class="stat-label">Resume Structure</div>
      <div class="stat-value" style="color:#10B981;">${format ? `${format.format_score}%` : 'N/A'}</div>
      <div class="stat-sub">${format ? `${format.detected_sections.length} standard sections detected` : 'Structure check unavailable'}</div>
    </div>
  </div>

  <h2>AI Evaluation Summary</h2>
  <div class="summary-box">${summaryText}</div>

  <h2>Essential Requirements (${essential.length})</h2>
  ${renderRequirementRows(essential)}

  <h2>Desirable Requirements (${desirable.length})</h2>
  ${renderRequirementRows(desirable)}

  <h2>Eligibility &amp; Clearance Checks (${eligibility.length})</h2>
  ${
    eligibility.length > 0
      ? renderRequirementRows(eligibility)
      : '<p class="muted">No separate eligibility or security clearance requirements were detected in the job description.</p>'
  }

  ${
    format
      ? `
      <h2>Resume Structure Analysis</h2>
      <div class="req-card">
        <div><strong>Detected Sections:</strong></div>
        <div class="pill-row">
          ${
            format.detected_sections.length > 0
              ? format.detected_sections
                  .map((s) => `<span class="pill">${escapeHtml(formatSectionLabel(s))}</span>`)
                  .join('')
              : '<span class="muted">None detected</span>'
          }
        </div>
        <div style="margin-top:10px;"><strong>Missing Standard Sections:</strong></div>
        <div class="pill-row">
          ${
            format.missing_sections.length > 0
              ? format.missing_sections
                  .map((s) => `<span class="pill pill-missing">${escapeHtml(formatSectionLabel(s))}</span>`)
                  .join('')
              : '<span class="muted">All standard sections detected</span>'
          }
        </div>
      </div>
    `
      : ''
  }

  <h2>Skill Gaps Summary</h2>
  <div class="req-card">
    <div><strong>Essential Gaps (${essentialGaps.length}):</strong> ${
      essentialGaps.length > 0
        ? escapeHtml(essentialGaps.map((g) => g.name).join(', '))
        : 'None'
    }</div>
    <div style="margin-top:6px;"><strong>Desirable Gaps (${desirableGaps.length}):</strong> ${
      desirableGaps.length > 0
        ? escapeHtml(desirableGaps.map((g) => g.name).join(', '))
        : 'None'
    }</div>
  </div>

  <h2>Personalized Recommendations</h2>
  ${
    recommendations.length > 0
      ? `<ul>${recommendations.map((rec) => `<li>${escapeHtml(rec)}</li>`).join('')}</ul>`
      : '<p class="muted">No additional recommendations provided.</p>'
  }

  <div class="disclaimer">
    <strong>Methodology &amp; Score Disclaimer:</strong> This score is an AI-assisted <em>estimated resume match</em> (${escapeHtml(result.scoring_method)}) based solely on textual evidence in the uploaded resume versus extracted job requirements. It is <strong>not</strong> an official employer ATS score. A status of &ldquo;Not Evidenced&rdquo; indicates the skill was not verified in the resume text and does not imply lack of capability. Never fabricate qualifications or experience.
  </div>
</body>
</html>
`;
}

export async function generateAndSharePdfReport(
  result: AnalysisResponse,
  createdAtIso?: string
): Promise<{ uri: string; shared: boolean }> {
  const html = buildReportHtml(result, createdAtIso);
  const { uri } = await Print.printToFileAsync({
    html,
    base64: false,
  });

  const canShare = await Sharing.isAvailableAsync();
  if (canShare) {
    await Sharing.shareAsync(uri, {
      mimeType: 'application/pdf',
      dialogTitle: 'Share ResumeIQ AI Report',
      UTI: 'com.adobe.pdf',
    });
    return { uri, shared: true };
  }

  return { uri, shared: false };
}
