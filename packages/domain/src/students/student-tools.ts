import type { StudentSupport } from './student-profile.ts';
import { studentSupports } from './student-profile.ts';

/**
 * The areas a support helps with. A teacher picks what a student needs in each area; the app
 * never asks for, stores or guesses a condition (dyslexia, ADHD...), so it covers every learning
 * difference, named or not, without holding a label about a child.
 */
export const supportAreas = [
  'reading',
  'writing',
  'math',
  'attention',
  'language',
  'memory',
  'classroom',
] as const;
export type SupportArea = (typeof supportAreas)[number];

export const supportArea: Readonly<Record<StudentSupport, SupportArea>> = {
  read_aloud: 'reading',
  easy_font: 'reading',
  larger_text: 'reading',
  high_contrast: 'reading',
  reading_ruler: 'reading',
  spoken_answers: 'writing',
  spelling_not_counted: 'writing',
  calculator: 'math',
  number_line: 'math',
  times_table: 'math',
  one_at_a_time: 'attention',
  focus_mode: 'attention',
  breaks: 'attention',
  check_ins: 'attention',
  slower_speech: 'language',
  simplified_language: 'language',
  visuals: 'language',
  bilingual_glossary: 'language',
  extra_time: 'memory',
  small_group: 'classroom',
  seating: 'classroom',
};

/** Each area with its supports, in the catalogue's order. */
export function supportsByArea(): readonly {
  readonly area: SupportArea;
  readonly supports: readonly StudentSupport[];
}[] {
  const ordered = [...studentSupports].sort(
    (a, b) => supportAreas.indexOf(supportArea[a]) - supportAreas.indexOf(supportArea[b]),
  );
  return supportAreas.map((area) => ({
    area,
    supports: ordered.filter((support) => supportArea[support] === area),
  }));
}

/** How the student's pages look at first; the student can change these on their own device. */
export interface DisplayChoices {
  readonly easyFont: boolean;
  readonly largerText: boolean;
  readonly highContrast: boolean;
  readonly readingRuler: boolean;
  readonly slowerSpeech: boolean;
  readonly focusMode: boolean;
}

/**
 * What a student's pages offer them. Display choices are only where they start; the other tools
 * change how work is done (a calculator, one question at a time, speaking answers), so only the
 * teacher turns them on.
 */
export interface StudentTools {
  readonly display: DisplayChoices;
  readonly readAloud: boolean;
  readonly calculator: boolean;
  readonly numberLine: boolean;
  readonly timesTable: boolean;
  readonly oneAtATime: boolean;
  readonly breaks: boolean;
  readonly spokenAnswers: boolean;
}

export const noStudentTools: StudentTools = {
  display: {
    easyFont: false,
    largerText: false,
    highContrast: false,
    readingRuler: false,
    slowerSpeech: false,
    focusMode: false,
  },
  readAloud: false,
  calculator: false,
  numberLine: false,
  timesTable: false,
  oneAtATime: false,
  breaks: false,
  spokenAnswers: false,
};

/**
 * The tools a student's supports open. Spoken answers also need the school's yes: the browser
 * sends the student's voice to its own speech service to turn it into text.
 */
export function studentTools(
  supports: readonly StudentSupport[],
  school: { readonly spokenAnswers: boolean },
): StudentTools {
  const has = (support: StudentSupport) => supports.includes(support);
  return {
    display: {
      easyFont: has('easy_font'),
      largerText: has('larger_text'),
      highContrast: has('high_contrast'),
      readingRuler: has('reading_ruler'),
      slowerSpeech: has('slower_speech'),
      focusMode: has('focus_mode'),
    },
    readAloud: has('read_aloud'),
    calculator: has('calculator'),
    numberLine: has('number_line'),
    timesTable: has('times_table'),
    oneAtATime: has('one_at_a_time'),
    breaks: has('breaks'),
    spokenAnswers: has('spoken_answers') && school.spokenAnswers,
  };
}

/** What a student's supports open on their own device in a live game: only what a game uses. */
export interface LiveTools extends Pick<
  StudentTools,
  'display' | 'readAloud' | 'calculator' | 'numberLine' | 'timesTable'
> {
  /** A right answer earns full speed points at any moment before the shared timer ends. */
  readonly extraTime: boolean;
}

export function liveTools(supports: readonly StudentSupport[]): LiveTools {
  const { display, readAloud, calculator, numberLine, timesTable } = studentTools(supports, {
    spokenAnswers: false,
  });
  return {
    display,
    readAloud,
    calculator,
    numberLine,
    timesTable,
    extraTime: supports.includes('extra_time'),
  };
}

/** Whether AI grading drafts should grade the ideas and leave spelling and grammar alone. */
export const spellingNotCounted = (supports: readonly StudentSupport[]): boolean =>
  supports.includes('spelling_not_counted');

const pageSupports: readonly StudentSupport[] = [
  'read_aloud',
  'easy_font',
  'larger_text',
  'high_contrast',
  'reading_ruler',
  'slower_speech',
  'spoken_answers',
  'calculator',
  'number_line',
  'times_table',
  'one_at_a_time',
  'focus_mode',
  'breaks',
];

/** Whether a support opens a tool on the student's own pages (the rest are notes for teachers). */
export const onStudentPages = (support: StudentSupport): boolean => pageSupports.includes(support);
