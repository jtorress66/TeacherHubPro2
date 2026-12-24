import type { AssistantSubject } from '../assistant/content-request.ts';
import type { StandardDomain } from '../lesson-plans/plan-standards.ts';
import {
  gradeLevels,
  isGradeLevel,
  standardSubjects,
  type GradeLevel,
  type StandardSubject,
} from './common-core.ts';
import { coursesOf, type ListCourse } from './list-course.ts';
import type { ListedStandard, StandardsList } from './standards-list.ts';

/** One row of a state's generated catalog; its place is a grade or a course's id. */
export type StateRow = readonly [
  code: string,
  subject: StandardSubject,
  place: string,
  domain: StandardDomain,
  description: string,
];

/** A state's list: like any other, and it can also be browsed by grade and course. */
export interface StateList extends StandardsList {
  readonly subjects: readonly StandardSubject[];
  /** The grades, then the courses, a subject has codes for. */
  readonly choicesFor: (subject: StandardSubject) => readonly string[];
  /** The codes of one of those choices, in the documents' order. */
  readonly codesAt: (subject: StandardSubject, choice: string) => readonly ListedStandard[];
  readonly courses: readonly ListCourse[];
}

/** English is one subject here, whichever name a form uses for it. */
const subjectOf = (subject: AssistantSubject): StandardSubject | null => {
  if (subject === 'english_language') return 'ela';
  return standardSubjects.find((own) => own === subject) ?? null;
};

/** A state's official standards, working as every other list does. */
export function stateList(input: {
  readonly name: string;
  readonly codePattern: RegExp;
  readonly rows: readonly StateRow[];
  readonly courses: readonly ListCourse[];
}): StateList {
  const { name, codePattern, rows, courses } = input;
  const byCode = new Map(rows.map((row) => [row[0], row]));
  const byPlace = new Map<string, ListedStandard[]>();
  for (const [code, subject, place, domain, description] of rows) {
    const key = `${subject}|${place}`;
    const own = byPlace.get(key) ?? [];
    if (own.length === 0) byPlace.set(key, own);
    own.push({ code, description, domain });
  }
  const codesAt = (subject: StandardSubject, choice: string) =>
    byPlace.get(`${subject}|${choice}`) ?? [];
  const coursesFor = (subject: AssistantSubject, grade: GradeLevel) =>
    coursesOf(courses, subject, grade);

  /** The course asked for, or the only one there is; null while it is not known. */
  const chosen = (subject: AssistantSubject, grade: GradeLevel, course?: string | null) => {
    const own = coursesFor(subject, grade);
    return own.find(({ id }) => id === course) ?? (own.length === 1 ? own[0] : undefined) ?? null;
  };

  return {
    name,
    codePattern,
    courses,
    subjects: standardSubjects.filter((subject) => rows.some((row) => row[1] === subject)),
    choicesFor: (subject) =>
      [...gradeLevels, ...courses.map(({ id }) => id)].filter(
        (choice) => codesAt(subject, choice).length > 0,
      ),
    codesAt,
    coursesFor,
    codesFor: (subject, grade, course) => {
      const own = subjectOf(subject);
      if (own === null) return [];
      const one = chosen(subject, grade, course);
      if (one !== null) return codesAt(own, one.id);
      return [
        ...codesAt(own, grade),
        ...coursesFor(subject, grade).flatMap((c) => codesAt(own, c.id)),
      ];
    },
    find: (code) => {
      const row = byCode.get(code);
      return row === undefined ? null : { code, description: row[4], domain: row[3] };
    },
    placeFor: (subject, grade, course) => {
      const own = subjectOf(subject);
      if (own === null) return null;
      const place = codesAt(own, grade).length > 0 ? grade : chosen(subject, grade, course)?.id;
      return place === undefined ? null : { subject: own, grade: place };
    },
    placesOf: (code) => {
      const row = byCode.get(code);
      return row === undefined ? [] : [{ subject: row[1], grade: row[2] }];
    },
  };
}

/** The course a code belongs to; null for a code written by grade. */
export function courseOfCode(list: StateList, code: string): ListCourse | null {
  const [place] = list.placesOf(code);
  if (place === undefined || isGradeLevel(place.grade)) return null;
  return list.courses.find(({ id }) => id === place.grade) ?? null;
}
