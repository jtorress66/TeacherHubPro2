import type { AssistantSubject } from '../assistant/content-request.ts';
import type { StandardDomain } from '../lesson-plans/plan-standards.ts';
import {
  findStandard,
  gradeLevels,
  standardsFor,
  standardSubjects,
  type GradeLevel,
  type StandardSubject,
} from './common-core.ts';
import {
  findPrStandard,
  prDomainOf,
  prStandardsFor,
  type PrChoice,
  type PrSubject,
  type PuertoRicoStandard,
} from './puerto-rico.ts';
import type { ListCourse } from './list-course.ts';
import { montana } from './montana.ts';
import { newJersey } from './new-jersey.ts';
import type { StateList } from './state-list.ts';
import {
  defaultStandardsList,
  officialListIds,
  type OfficialListId,
  type StandardsListId,
  type StateListId,
} from './standards-list-ids.ts';
import { texas } from './texas.ts';
import { washington } from './washington.ts';

export interface ListedStandard {
  readonly code: string;
  readonly description: string;
  /** The plan category the code goes in; null for the plan's US Common Core box. */
  readonly domain: StandardDomain | null;
}

/** Where a list opens: its own name for the subject, and a grade, school level or course it has. */
export interface ListPlace {
  readonly subject: string;
  /** Empty when codes that several courses share cannot tell which one. */
  readonly grade: string;
}

export interface StandardsList {
  /** The list's name in a request to the AI. */
  readonly name: string;
  /**
   * The codes for a subject and grade, in the documents' order; none for a subject not covered.
   * Where the list goes by course, only the course's when it is known.
   */
  readonly codesFor: (
    subject: AssistantSubject,
    grade: GradeLevel,
    course?: string | null,
  ) => readonly ListedStandard[];
  /** The courses the list splits a subject and grade into; none for a list that goes by grade. */
  readonly coursesFor: (subject: AssistantSubject, grade: GradeLevel) => readonly ListCourse[];
  readonly find: (code: string) => ListedStandard | null;
  /** Where the list's codes for a subject and grade are; null when it has none, or not one place. */
  readonly placeFor: (
    subject: AssistantSubject,
    grade: GradeLevel,
    course?: string | null,
  ) => ListPlace | null;
  /** Everywhere a code is listed; none for a code that is not this list's. */
  readonly placesOf: (code: string) => readonly ListPlace[];
  /** How this list's codes are written, to spot them in text, official or not. */
  readonly codePattern: RegExp;
}

const isStandardSubject = (subject: AssistantSubject): subject is StandardSubject =>
  (standardSubjects as readonly string[]).includes(subject);

const listed = (standard: { code: string; description: string }): ListedStandard => ({
  code: standard.code,
  description: standard.description,
  domain: null,
});

const commonCore: StandardsList = {
  name: 'Common Core',
  coursesFor: () => [],
  codesFor: (subject, grade) =>
    isStandardSubject(subject) ? standardsFor(subject, grade).map(listed) : [],
  find: (code) => {
    const standard = findStandard(code);
    return standard === null ? null : listed(standard);
  },
  placeFor: (subject, grade) =>
    isStandardSubject(subject) && standardsFor(subject, grade).length > 0
      ? { subject, grade }
      : null,
  placesOf: (code) => {
    const standard = findStandard(code);
    return (standard?.grades ?? []).map((grade) => ({ subject: standard?.subject ?? '', grade }));
  },
  codePattern: /CCSS\.[A-Za-z0-9.-]*[A-Za-z0-9]/gu,
};

const prSubjectOf: Partial<Record<AssistantSubject, PrSubject>> = {
  math: 'math',
  ela: 'english',
  english_language: 'english',
  spanish: 'spanish',
  science: 'science',
  social_studies: 'social_studies',
};

const prListed = (standard: PuertoRicoStandard): ListedStandard => ({
  code: standard.code,
  description: standard.description,
  domain: prDomainOf(standard),
});

const firstHighGrade = gradeLevels.indexOf('9');

/** The grade, or its school level where the documents have no codes by grade. */
function prChoiceFor(subject: PrSubject, grade: GradeLevel): PrChoice {
  if (prStandardsFor(subject, grade).length > 0) return grade;
  return gradeLevels.indexOf(grade) >= firstHighGrade ? 'high' : 'intermediate';
}

const prCodes = (subject: PrSubject, grade: GradeLevel): readonly PuertoRicoStandard[] =>
  prStandardsFor(subject, prChoiceFor(subject, grade));

const puertoRico: StandardsList = {
  name: 'Puerto Rico Department of Education',
  coursesFor: () => [],
  codesFor: (subject, grade) => {
    const own = prSubjectOf[subject];
    return own === undefined ? [] : prCodes(own, grade).map(prListed);
  },
  find: (code) => {
    const standard = findPrStandard(code);
    return standard === null ? null : prListed(standard);
  },
  placeFor: (subject, grade) => {
    const own = prSubjectOf[subject];
    if (own === undefined || prCodes(own, grade).length === 0) return null;
    return { subject: own, grade: prChoiceFor(own, grade) };
  },
  placesOf: (code) => {
    const standard = findPrStandard(code);
    if (standard === null) return [];
    const { subject, grades, level } = standard;
    return [...grades, ...(level === null ? [] : [level])].map((grade) => ({ subject, grade }));
  },
  // A grade, "EI" or "ES" (middle and high school), capital letters, then at least one more part: 8.L.NE.2.
  codePattern: /(?<![\w.])(?:K|E[IS]|\d{1,2})\.[A-Z]+(?:\.[A-Za-z0-9]+)+/gu,
};

export const stateLists: Readonly<Record<StateListId, StateList>> = {
  texas,
  washington,
  new_jersey: newJersey,
  montana,
};

export const standardsLists: Readonly<Record<OfficialListId, StandardsList>> = {
  common_core: commonCore,
  puerto_rico: puertoRico,
  // Named one by one: a spread here would send every list to the browser.
  texas,
  washington,
  new_jersey: newJersey,
  montana,
};

export interface FoundStandard extends ListedStandard {
  readonly list: StandardsListId;
}

/** Where a code comes from: a list, or typed by the teacher. */
export type StandardSource = StandardsListId | 'typed';

/** A standard's code, which list it comes from, and its description when known. */
export interface StandardInfo {
  readonly code: string;
  readonly source: StandardSource;
  readonly description: string | null;
}

/** The lists a school works with, asked as one. */
export interface StandardsBook {
  readonly lists: Readonly<Partial<Record<StandardsListId, StandardsList>>>;
  /** A code in any of the lists, and which list; null for any other code. */
  readonly find: (code: string) => FoundStandard | null;
  /** What a code says; any code not in the lists is the teacher's own. */
  readonly describe: (code: string) => StandardInfo;
}

export function bookOf(lists: StandardsBook['lists']): StandardsBook {
  // The school's own words come before an official list's for the same code.
  const order = (['own', ...officialListIds] as const).filter((id) => lists[id] !== undefined);
  const find = (code: string): FoundStandard | null => {
    for (const id of order) {
      const standard = lists[id]?.find(code) ?? null;
      if (standard !== null) return { ...standard, list: id };
    }
    return null;
  };
  return {
    lists,
    find,
    describe: (code) => {
      const found = find(code);
      return found === null
        ? { code, source: 'typed', description: null }
        : { code, source: found.list, description: found.description };
    },
  };
}

/** The official lists alone, for a school without its own. */
export const officialStandards: StandardsBook = bookOf(standardsLists);

/** Everything in a text written like one of a list's codes, on the list or not. */
export const citedCodes = (
  list: StandardsListId,
  text: string,
  book: StandardsBook = officialStandards,
): readonly string[] => {
  const pattern = book.lists[list]?.codePattern;
  return pattern === undefined ? [] : (text.match(pattern) ?? []);
};

/**
 * Removes any code that is not on its list, so none is ever invented: Common Core codes always,
 * and anything written like a code of the list the teacher chose.
 */
export function removeUnknownCodes(
  text: string,
  chosen: StandardsListId = defaultStandardsList,
  book: StandardsBook = officialStandards,
): string {
  let cleaned = text;
  for (const id of new Set([defaultStandardsList, chosen])) {
    const list = book.lists[id];
    if (list === undefined) continue;
    cleaned = cleaned.replace(list.codePattern, (code) => (list.find(code) === null ? '' : code));
  }
  return cleaned.replace(/ {2,}/g, ' ');
}

/** Where codes go in a week's plan: the US Common Core box, or each code's category. */
export function placeCodes(
  codes: readonly string[],
  book: StandardsBook = officialStandards,
): {
  readonly standards: readonly string[];
  readonly domainStandards: Readonly<Partial<Record<StandardDomain, readonly string[]>>>;
} {
  const standards: string[] = [];
  const domainStandards: Partial<Record<StandardDomain, string[]>> = {};
  for (const code of codes) {
    const found = book.find(code);
    if (found !== null && found.domain === null) standards.push(code);
    else (domainStandards[found?.domain ?? 'other'] ??= []).push(code);
  }
  return { standards, domainStandards };
}
