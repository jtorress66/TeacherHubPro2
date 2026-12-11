import type { Language } from '../shared/language.ts';
import type { GradeLevel } from '../standards/common-core.ts';
import { findPrStandard, prDomainOf } from '../standards/puerto-rico.ts';
import type { StandardDomain } from './plan-standards.ts';
import type { ActivityType, PlanDayInput, WeeklyBodyInput } from './weekly-plan.ts';
import { earlyStarters } from './starters/early-grades.ts';
import { highSchoolStarters } from './starters/high-school.ts';
import { middleSchoolStarters } from './starters/middle-school.ts';
import { originalStarters } from './starters/original.ts';
import { upperElementaryStarters } from './starters/upper-elementary.ts';

/** The subjects a starter can teach; the templates page filters by them. */
export const starterSubjects = [
  'math',
  'ela',
  'science',
  'social_studies',
  'spanish',
  'english_language',
] as const;

export type StarterSubject = (typeof starterSubjects)[number];

/** The grade bands the templates page filters by. */
export const gradeBands = ['k-2', '3-5', '6-8', '9-12'] as const;

export type GradeBand = (typeof gradeBands)[number];

export interface StarterText {
  readonly name: string;
  readonly description: string;
  readonly objective: string;
  readonly skills: readonly string[];
  /** Theme and notes for Monday to Friday. */
  readonly days: readonly (readonly [theme: string, notes: string])[];
}

/** A ready-made weekly plan a teacher can start from, written in every language. */
export interface StarterTemplate {
  readonly id: string;
  readonly subject: StarterSubject;
  /** The grades it suits, in order. */
  readonly grades: readonly [GradeLevel, ...GradeLevel[]];
  /** US Common Core codes. */
  readonly standards: readonly string[];
  /** Puerto Rico codes, placed in the plan's standards categories. */
  readonly prStandards: readonly string[];
  readonly activities: readonly (readonly ActivityType[])[];
  readonly text: Readonly<Record<Language, StarterText>>;
}

export const starterTemplates: readonly [StarterTemplate, ...StarterTemplate[]] = [
  ...originalStarters,
  ...earlyStarters,
  ...upperElementaryStarters,
  ...middleSchoolStarters,
  ...highSchoolStarters,
];

export const starterText = (starter: StarterTemplate, language: Language): StarterText =>
  starter.text[language];

export const findStarter = (id: string): StarterTemplate | null =>
  starterTemplates.find((starter) => starter.id === id) ?? null;

/** "K", "3" or "6–8". */
export function starterGrades(starter: StarterTemplate): string {
  const first = starter.grades[0];
  const last = starter.grades[starter.grades.length - 1] ?? first;
  return first === last ? first : `${first}–${last}`;
}

const bandOfGrade = (grade: GradeLevel): GradeBand => {
  if (grade === 'K' || grade === '1' || grade === '2') return 'k-2';
  const number = Number(grade);
  if (number <= 5) return '3-5';
  return number <= 8 ? '6-8' : '9-12';
};

/** The band a starter is listed under: its first grade's. */
export const gradeBandOf = (starter: StarterTemplate): GradeBand => bandOfGrade(starter.grades[0]);

/** The starters in a grade band and subject; a missing choice means any. */
export function filterStarters(
  starters: readonly StarterTemplate[],
  choice: { readonly band?: GradeBand; readonly subject?: StarterSubject },
): readonly StarterTemplate[] {
  return starters.filter(
    (starter) =>
      (choice.band === undefined || gradeBandOf(starter) === choice.band) &&
      (choice.subject === undefined || starter.subject === choice.subject),
  );
}

/** Puerto Rico codes grouped by the plan category each belongs in. */
function prCategories(codes: readonly string[]): Partial<Record<StandardDomain, string[]>> {
  const categories: Partial<Record<StandardDomain, string[]>> = {};
  for (const code of codes) {
    const standard = findPrStandard(code);
    if (standard === null) continue;
    const domain = prDomainOf(standard);
    (categories[domain] ??= []).push(code);
  }
  return categories;
}

/** The starter as a one-week plan beginning on `weekStart`. */
export function starterBody(
  starter: StarterTemplate,
  language: Language,
  weekStart: string,
): WeeklyBodyInput {
  const text = starterText(starter, language);
  const days: PlanDayInput[] = text.days.map(([theme, notes], index) => ({
    theme,
    notes,
    activities: (starter.activities[index] ?? []).map((type) => ({ type })),
  }));
  return {
    kind: 'weekly',
    unit: text.name,
    weeks: [
      {
        weekStart,
        objective: text.objective,
        skills: text.skills,
        standards: starter.standards,
        domainStandards: prCategories(starter.prStandards),
        days,
      },
    ],
  };
}

/** ISO 8601 week number of a date. */
export function isoWeek(date: Date): number {
  const day = new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
  const weekday = day.getUTCDay() || 7;
  day.setUTCDate(day.getUTCDate() + 4 - weekday);
  const yearStart = Date.UTC(day.getUTCFullYear(), 0, 1);
  return Math.ceil(((day.getTime() - yearStart) / 86_400_000 + 1) / 7);
}

/** One starter is featured each week, in turn. */
export const templateOfTheWeek = (now: Date): StarterTemplate =>
  starterTemplates[isoWeek(now) % starterTemplates.length] ?? starterTemplates[0];
