import type {
  AssistantSubject,
  GradeLevel,
  PrChoice,
  PrSubject,
  StandardDomain,
  StateListId,
  StandardSubject,
  StateSubject,
} from '@thp/domain';
import type { StandardsOptions } from '../server/plan-standards-options.ts';

/**
 * Which list the plan's "Choose codes" buttons show, with its subject and grade; null until they
 * are known, never a guess. It only filters the buttons' lists; it is never saved.
 */
export type StandardsSelection =
  | { readonly list: 'none' }
  | {
      readonly list: 'own';
      readonly subject: AssistantSubject | null;
      readonly grade: GradeLevel | null;
    }
  | { readonly list: 'pr'; readonly subject: PrSubject | null; readonly grade: PrChoice | null }
  | {
      readonly list: 'cc';
      readonly subject: StandardSubject | null;
      readonly grade: GradeLevel | null;
    }
  | {
      readonly list: StateListId;
      readonly subject: StateSubject | null;
      /** A grade, or the id of a high school course. */
      readonly grade: string | null;
    };

/** A list with its subject and grade known, so its codes can load. */
export type ChosenList =
  | { readonly list: 'own'; readonly subject: AssistantSubject; readonly grade: GradeLevel }
  | { readonly list: 'pr'; readonly subject: PrSubject; readonly grade: PrChoice }
  | { readonly list: 'cc'; readonly subject: StandardSubject; readonly grade: GradeLevel }
  | { readonly list: StateListId; readonly subject: StateSubject; readonly grade: string };

export type StandardsList = StandardsSelection['list'];

const isStateList = (options: StandardsOptions, list: string): list is StateListId =>
  Object.hasOwn(options.courses, list);

/** The lists to choose from; the school's own comes first, once it has one. */
export const listsOf = (options: StandardsOptions): readonly StandardsList[] => [
  ...(options.ownName === null ? [] : (['own'] as const)),
  'pr',
  'cc',
  ...Object.keys(options.courses).filter((list) => isStateList(options, list)),
  'none',
];

export const noList: StandardsSelection = { list: 'none' };

/** The selection when its codes can load; null while the subject or the grade is not known. */
export function chosenOf(selection: StandardsSelection): ChosenList | null {
  if (selection.list === 'none' || selection.subject === null || selection.grade === null) {
    return null;
  }
  return selection as ChosenList;
}

/** The chosen list's subjects. */
export function subjectsOf(selection: StandardsSelection, options: StandardsOptions): string[] {
  return selection.list === 'none' ? [] : Object.keys(options[selection.list]);
}

/** The grades the chosen subject has codes for; every grade of the list before one is chosen. */
export function gradesOf(
  selection: StandardsSelection,
  options: StandardsOptions,
): readonly string[] {
  if (selection.list === 'none') return [];
  const grades: Readonly<Record<string, readonly string[] | undefined>> = options[selection.list];
  if (selection.subject !== null) return grades[selection.subject] ?? [];
  // School levels and courses belong to a subject: they show once it is chosen.
  return [...new Set(Object.values(grades).flatMap((own) => own ?? []))].filter((grade) =>
    /^(?:K|\d+)$/u.test(grade),
  );
}

/** The plan categories the chosen subject has codes in; null until a subject is chosen. */
export function domainsOf(
  selection: StandardsSelection,
  options: StandardsOptions,
): readonly StandardDomain[] | null {
  if (selection.list === 'own' && selection.subject !== null) {
    return options.domains.own[selection.subject] ?? null;
  }
  if (selection.list === 'pr' && selection.subject !== null) {
    return options.domains.pr[selection.subject];
  }
  if (selection.list === 'cc' && selection.subject !== null) {
    return options.domains.cc[selection.subject];
  }
  if (selection.list !== 'none' && isStateList(options, selection.list)) {
    const { list, subject } = selection;
    return subject === null ? null : (options.domains[list][subject as StateSubject] ?? null);
  }
  return null;
}

/** The categories a loaded list has codes for: only they get a "Choose codes" button. */
export function categoriesWithCodes(
  codes: readonly { readonly domain: StandardDomain }[],
): ReadonlySet<StandardDomain> {
  return new Set(codes.map((code) => code.domain));
}

/** A list opens on the subject and grade the plan is about; the teacher picks what is not known. */
export function chooseList(list: StandardsList, options: StandardsOptions): StandardsSelection {
  if (list === 'none') return noList;
  const empty: StandardsSelection = { list, subject: null, grade: null };
  const place = options.places[list];
  if (place === undefined) return empty;
  return chooseGrade(chooseSubject(empty, place.subject, options), place.grade, options);
}

/** A new subject keeps the grade, or its school level, when it has codes for it. */
export function chooseSubject(
  selection: StandardsSelection,
  subject: string,
  options: StandardsOptions,
): StandardsSelection {
  if (selection.list === 'own' && isKey(options.own, subject))
    return { ...selection, subject, grade: gradeIn(options.own[subject] ?? [], selection.grade) };
  if (selection.list === 'pr' && isKey(options.pr, subject))
    return { ...selection, subject, grade: gradeIn(options.pr[subject], selection.grade) };
  if (selection.list === 'cc' && isKey(options.cc, subject))
    return { ...selection, subject, grade: gradeIn(options.cc[subject], selection.grade) };
  if (
    selection.list !== 'none' &&
    isStateList(options, selection.list) &&
    isKey(options[selection.list], subject)
  ) {
    const { list, grade } = selection;
    return { list, subject, grade: gradeIn(options[list][subject] ?? [], grade) };
  }
  return selection;
}

/** A grade the chosen subject has; any other is ignored. */
export function chooseGrade(
  selection: StandardsSelection,
  grade: string,
  options: StandardsOptions,
): StandardsSelection {
  if (selection.list === 'none') return selection;
  const found = gradeIn(gradesOf(selection, options), grade);
  return found === null ? selection : ({ ...selection, grade: found } as StandardsSelection);
}

/** The class's grade, until the teacher or the plan says which. */
export const withClassGrade = (
  selection: StandardsSelection,
  classGrade: string | null,
  options: StandardsOptions,
): StandardsSelection =>
  selection.list === 'none' || selection.grade !== null || classGrade === null
    ? selection
    : chooseGrade(selection, classGrade, options);

function isKey<K extends string>(
  record: Readonly<Partial<Record<K, unknown>>>,
  key: string,
): key is K {
  return Object.hasOwn(record, key);
}

function includes<T extends string>(values: readonly T[], value: string): value is T {
  return (values as readonly string[]).includes(value);
}

/** The school level a middle or high school grade is in, for lists that go by level. */
function levelOf(grade: string): string | null {
  const number = Number(grade);
  if (!(number >= 7)) return null;
  return number >= 9 ? 'high' : 'intermediate';
}

/** The wanted grade, or its school level, when the subject has it. */
function gradeIn<T extends string>(grades: readonly T[], wanted: string | null): T | null {
  if (wanted === null) return null;
  if (includes(grades, wanted)) return wanted;
  const level = levelOf(wanted);
  return level !== null && includes(grades, level) ? level : null;
}
