export interface ResumeTip {
  id: string;
  title: string;
  description: string;
  category: 'Structure' | 'Evidence' | 'Alignment' | 'Clarity';
}

export const RESUME_IMPROVEMENT_TIPS: ResumeTip[] = [
  {
    id: 'tip-evidence',
    title: 'Anchor skills in measurable work',
    description:
      'Pair technical skills with concrete projects, production context, and outcomes rather than listing isolated keywords.',
    category: 'Evidence',
  },
  {
    id: 'tip-sections',
    title: 'Use standard section headings',
    description:
      'Clear headings like Summary, Experience, Projects, Technical Skills, and Education help both recruiters and parsers locate details quickly.',
    category: 'Structure',
  },
  {
    id: 'tip-role-fit',
    title: 'Mirror essential role terminology accurately',
    description:
      'Describe your authentic experience using the exact domain terms from the job description when they accurately reflect your work.',
    category: 'Alignment',
  },
  {
    id: 'tip-eligibility',
    title: 'Clarify work authorization and clearances early',
    description:
      'If a role specifies security clearances or location eligibility, verify requirements directly with the employer.',
    category: 'Clarity',
  },
];
