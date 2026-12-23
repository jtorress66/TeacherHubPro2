import type { GradeLevel, PrChoice, PrSubject, StandardDomain, StandardSubject } from '@thp/domain';
import type { StandardsOptions } from '../server/plan-standards-options.ts';

/**
 * Which list the plan's "Choose codes" buttons show, with its subject and grade. It only filters
 * the buttons' lists; it is never saved.
 */
export type StandardsSelection =
  | { readonly list: 'none' }
  | { readonly list: 'pr'; readonly subject: PrSubject; readonly grade: PrChoice }
  | { readonly list: 'cc'; readonly subject: StandardSubject; readonly grade: GradeLevel };

export type StandardsList = StandardsSelection['list'];

export const standardsLists: readonly StandardsList[] = ['none', 'pr', 'cc'];

export const noList: StandardsSelection = { list: 'none' };

/** The subjects and each subject's grades of the chosen list. */
export function choicesOf(
  selection: StandardsSelection,
  options: StandardsOptions,
): Readonly<Record<string, readonly string[]>> {
  if (selection.list === 'none') return {};
  return selection.list === 'pr' ? options.pr : options.cc;
}

/** The categories a loaded list has codes for: only they get a "Choose codes" button. */
export function categoriesWithCodes(
  codes: readonly { readonly domain: StandardDomain }[],
): ReadonlySet<StandardDomain> {
  return new Set(codes.map((code) => code.domain));
}

/** A list opens on what the plan is about, or its first subject at the class's grade. */
export function chooseList(
  list: StandardsList,
  options: StandardsOptions,
  startGrade: PrChoice | '',
): StandardsSelection {
  if (list === 'none') return noList;
  const first = firstOf(list, options, startGrade);
  const place = options.places[list];
  if (place === undefined) return first;
  return chooseGrade(chooseSubject(first, place.subject, options), place.grade, options);
}

/** The list's first subject, at the class's grade when the subject has it. */
function firstOf(
  list: Exclude<StandardsList, 'none'>,
  options: StandardsOptions,
  startGrade: PrChoice | '',
): StandardsSelection {
  if (list === 'pr') {
    const subject = Object.keys(options.pr)[0] as PrSubject;
    return { list, subject, grade: gradeIn(options.pr[subject], startGrade, 'K') };
  }
  // English Language Arts has codes in every category; Math's all go under "other".
  const subject: StandardSubject = 'ela';
  return { list, subject, grade: gradeIn(options.cc[subject], startGrade, 'K') };
}

/** A new subject keeps the grade when it has it; otherwise its first grade. */
export function chooseSubject(
  selection: StandardsSelection,
  subject: string,
  options: StandardsOptions,
): StandardsSelection {
  if (selection.list === 'pr' && isKey(options.pr, subject))
    return { ...selection, subject, grade: gradeIn(options.pr[subject], selection.grade, 'K') };
  if (selection.list === 'cc' && isKey(options.cc, subject))
    return { ...selection, subject, grade: gradeIn(options.cc[subject], selection.grade, 'K') };
  return selection;
}

/** A grade the chosen subject has; any other is ignored. */
export function chooseGrade(
  selection: StandardsSelection,
  grade: string,
  options: StandardsOptions,
): StandardsSelection {
  if (selection.list === 'pr' && includes(options.pr[selection.subject], grade))
    return { ...selection, grade };
  if (selection.list === 'cc' && includes(options.cc[selection.subject], grade))
    return { ...selection, grade };
  return selection;
}

function isKey<K extends string>(record: Readonly<Record<K, unknown>>, key: string): key is K {
  return Object.hasOwn(record, key);
}

function includes<T extends string>(values: readonly T[], value: string): value is T {
  return (values as readonly string[]).includes(value);
}

/** The wanted grade when the subject has it; otherwise its first (kindergarten for an empty list). */
function gradeIn<T extends string>(grades: readonly T[], wanted: string, fallback: T): T {
  return includes(grades, wanted) ? wanted : (grades[0] ?? fallback);
}
