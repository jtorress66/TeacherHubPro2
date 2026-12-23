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

/** The official lists the app holds. A new list adds an id here and an entry in the registry. */
export const standardsListIds = ['common_core', 'puerto_rico'] as const;
export type StandardsListId = (typeof standardsListIds)[number];

export const defaultStandardsList: StandardsListId = 'common_core';

export const isStandardsListId = (value: string): value is StandardsListId =>
  (standardsListIds as readonly string[]).includes(value);

export interface ListedStandard {
  readonly code: string;
  readonly description: string;
  /** The plan category the code goes in; null for the plan's US Common Core box. */
  readonly domain: StandardDomain | null;
}

/** Where a list opens: its own name for the subject, and a grade (or school level) it has. */
export interface ListPlace {
  readonly subject: string;
  readonly grade: string;
}

export interface StandardsList {
  /** The list's name in a request to the AI. */
  readonly name: string;
  /** The codes for a subject and grade, in the documents' order; none for a subject not covered. */
  readonly codesFor: (subject: AssistantSubject, grade: GradeLevel) => readonly ListedStandard[];
  readonly find: (code: string) => ListedStandard | null;
  /** Where the list's codes for a subject and grade are; null when it has none. */
  readonly placeFor: (subject: AssistantSubject, grade: GradeLevel) => ListPlace | null;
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

export const standardsLists: Readonly<Record<StandardsListId, StandardsList>> = {
  common_core: commonCore,
  puerto_rico: puertoRico,
};

/** Everything in a text written like one of a list's codes, official or not. */
export const citedCodes = (list: StandardsListId, text: string): readonly string[] =>
  text.match(standardsLists[list].codePattern) ?? [];

export interface FoundStandard extends ListedStandard {
  readonly list: StandardsListId;
}

/** A code in any official list, and which list; null for any other code. */
export function findInLists(code: string): FoundStandard | null {
  for (const list of standardsListIds) {
    const standard = standardsLists[list].find(code);
    if (standard !== null) return { ...standard, list };
  }
  return null;
}

/**
 * Removes any code that is not official, so none is ever invented: Common Core codes always, and
 * anything written like a code of the list the teacher chose.
 */
export function removeUnknownCodes(
  text: string,
  chosen: StandardsListId = defaultStandardsList,
): string {
  const lists = new Set([defaultStandardsList, chosen]);
  let cleaned = text;
  for (const id of lists) {
    const { codePattern, find } = standardsLists[id];
    cleaned = cleaned.replace(codePattern, (code) => (find(code) === null ? '' : code));
  }
  return cleaned.replace(/ {2,}/g, ' ');
}

/** Where codes go in a week's plan: the US Common Core box, or each code's category. */
export function placeCodes(codes: readonly string[]): {
  readonly standards: readonly string[];
  readonly domainStandards: Readonly<Partial<Record<StandardDomain, readonly string[]>>>;
} {
  const standards: string[] = [];
  const domainStandards: Partial<Record<StandardDomain, string[]>> = {};
  for (const code of codes) {
    const domain = findInLists(code)?.domain ?? null;
    if (domain === null) standards.push(code);
    else (domainStandards[domain] ??= []).push(code);
  }
  return { standards, domainStandards };
}
