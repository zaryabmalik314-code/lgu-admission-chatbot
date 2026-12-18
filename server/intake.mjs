/**
 * The current admission intake: which programs are open, and until when.
 *
 * This is the single place to edit at the start of each intake. faq.mjs builds
 * its program lists from it, llm.mjs puts it in the system prompt, and
 * retrieve.mjs injects it as a knowledge-base chunk and hides the pages of
 * programs that are not open — so a re-scrape of lgu.edu.pk can't bring a
 * closed program back into answers.
 *
 * Source: LGU's printed Spring 2027 admissions flyer ("Programmes We Offer").
 */

export const INTAKE = {
  name: 'Spring 2027',
  open: true,
  lastDate: '31 January 2027',
  lastDateShort: '31 Jan 2027',
};

/** Open programs, grouped by department, in the flyer's order. */
export const OFFERED = [
  {
    department: 'Department of Mathematics',
    programs: ['BS Computational Mathematics & Artificial Intelligence (CMAI)'],
  },
  {
    department: 'Department of Psychology',
    programs: ['Bachelors in Psychology'],
  },
  {
    department: 'Department of Management Sciences',
    programs: [
      'BBA (specialization in Marketing, HRM, Supply Chain Management)',
      'BS Accounting and Finance (BSAF)',
      'MBA (Business and Non-Business)',
    ],
  },
  {
    department: 'Department of Criminology & Forensic Sciences',
    programs: [
      'BS Criminology (Digital Forensics & Cyber Crime Investigation)',
      'BS Criminology (Crime Scene Investigation)',
      'BS Criminology (Financial Crime Investigation)',
    ],
  },
  {
    department: 'Department of Allied Health and Molecular Sciences',
    programs: [
      'BS Human Nutrition and Dietetics (HND)',
      'MS Human Nutrition and Dietetics (MS HND)',
      'M.Phil Microbiology',
    ],
  },
  {
    department: 'Department of Media and Communication Studies',
    programs: ['BS Media and Communication Studies', 'MS Media and Communication Studies'],
  },
];

export const OFFERED_BS = [
  'BS Computational Mathematics & AI (CMAI)',
  'Bachelors in Psychology',
  'BBA (Marketing, HRM, Supply Chain Management)',
  'BS Accounting and Finance (BSAF)',
  'BS Criminology (Digital Forensics & Cyber Crime Investigation / Crime Scene Investigation / Financial Crime Investigation)',
  'BS Human Nutrition and Dietetics (HND)',
  'BS Media and Communication Studies',
];

export const OFFERED_GRAD = [
  'MBA (Business and Non-Business)',
  'MS Human Nutrition and Dietetics (MS HND)',
  'M.Phil Microbiology',
  'MS Media and Communication Studies',
];

/** Markdown list of the open programs, grouped by department. */
export function offeredListMarkdown() {
  return OFFERED.map((d) => `**${d.department}**\n${d.programs.map((p) => `- ${p}`).join('\n')}`).join('\n\n');
}

/** Plain-text version for the knowledge base and the system prompt. */
export function offeredListPlain() {
  return OFFERED.map((d) => `${d.department}: ${d.programs.join('; ')}`).join('\n');
}

/**
 * Programs students ask about that are NOT open this intake. Matched against
 * the lowercased question. CMAI's own name contains "artificial intelligence"
 * and "mathematics", so the CMAI exclusion is applied by the caller.
 */
export const NOT_OFFERED_PATTERN =
  /\b(bscs|bsse|bsit|bsds|bsai|bs\s*ai|bs\s*cs|bs\s*se|bs\s*it|bs\s*ds|bs\s*cy(ber)?\s*sec|mscs|msit|msds|msai|ms\s*cs|ms\s*ai|ms\s*ds|ms\s*it|mscp|ph\.?\s?d|doctorate|doctoral|computer science|software engineering|information technology|data science|cyber\s*security|biotech(nology)?|biochemistry|zoology|botany|chemistry|physics|genetics|economics|international relations|islamic studies|bs\s*english|bs\s*urdu|m\.?\s?phil\s*(english|urdu|math(ematics)?|mass\s*com(munication)?|islamic|international|applied psych(ology)?)|clinical psych(ology)?|ms\s*psych(ology)?|bs\s*math(s|ematics)?|bs\s*stat(s|istics)?|digital business|adp|associate degree)\b/i;

/** True if the question is about CMAI (whose name overlaps the pattern above). */
export const CMAI_PATTERN = /\bcmai\b|computational math/i;

/**
 * Pages of programs and departments that are not open this intake. Their
 * chunks stay in data/kb.json (so a later intake can switch them back on by
 * emptying this list) but retrieval skips them.
 */
export const HIDDEN_URLS = new Set([
  'https://lgu.edu.pk/programs/mphil-mass-communication',
  'https://lgu.edu.pk/programs/bs-artificial-intelligence',
  'https://lgu.edu.pk/programs/bs-computer-science',
  'https://lgu.edu.pk/programs/ms-computer-science',
  'https://lgu.edu.pk/programs/ms-artificial-intelligence',
  'https://lgu.edu.pk/programs/phd-computer-science',
  'https://lgu.edu.pk/programs/bs-software-engineering',
  'https://lgu.edu.pk/programs/bs-data-science',
  'https://lgu.edu.pk/programs/ms-data-science',
  'https://lgu.edu.pk/programs/mphil-mathematics',
  'https://lgu.edu.pk/programs/phd-mathematics',
  'https://lgu.edu.pk/departments/department-of-computer-science',
  'https://lgu.edu.pk/departments/department-of-artificial-intelligence',
  'https://lgu.edu.pk/departments/department-of-software-engineering',
]);

/** BS-level scholarships printed on the Spring 2027 flyer. */
export const SPRING_SCHOLARSHIP_TABLE = `| Intermediate Marks | Tuition Fee Exemption |
|---|---|
| Position Holder (all BS programs) | 100% |
| 85% & above | 50% |
| 80% to 84.99% | 25% |
| Garrison & Kinship Based Scholarship | 25% |`;

/** Knowledge-base chunk injected at load time (see retrieve.mjs). */
export function intakeChunks() {
  return [
    {
      id: 'intake-status',
      title: `Admission Status — ${INTAKE.name}`,
      url: 'https://admissions.lgu.edu.pk',
      pos: 0,
      text:
        `LGU Admissions Status: ${INTAKE.name} admissions are OPEN until ${INTAKE.lastDate}.\n` +
        `Programs offered in ${INTAKE.name} (ONLY these are open for admission):\n${offeredListPlain()}\n` +
        `No other program is offered in ${INTAKE.name}. Not offered this intake: BS Computer Science (BSCS), BS Software Engineering, BS IT, BS Data Science, BS Artificial Intelligence, BS Cyber Security, MS CS/AI/DS/IT, PhD programs, M.Phil Mathematics, M.Phil Mass Communication, and the other programs on LGU's full catalog.\n` +
        `Spring 2027 classes start 30 Jan 2027 (MS/MPhil) and 1 Feb 2027 (BS).\n` +
        `Apply online: https://admissions.lgu.edu.pk/\n` +
        `Admission queries: 0322-2757543, 0329-4292976, admissions@lgu.edu.pk`,
    },
    {
      id: 'intake-scholarships',
      title: `Scholarships (BS Level) — ${INTAKE.name}`,
      url: 'https://lgu.edu.pk/admissions/scholarships',
      pos: 0,
      text:
        `${INTAKE.name} scholarships for BS programs (tuition fee exemption):\n` +
        `Position Holder (all BS programs): 100%\n85% & above in Intermediate: 50%\n80% to 84.99% in Intermediate: 25%\nGarrison & Kinship Based Scholarship: 25%\n` +
        `Scholarship support is merit-based, need-based, kinship-based and LGU employee-based. GPA must be maintained for scholarship eligibility.`,
    },
  ];
}
