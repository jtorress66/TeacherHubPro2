import type { AssistantSubject } from '../assistant/content-request.ts';
import type { StandardDomain } from '../lesson-plans/plan-standards.ts';
import { gradeLevels, isGradeLevel, type GradeLevel } from './common-core.ts';
import { coursesOf, stateSubjects, type ListCourse, type StateSubject } from './list-course.ts';
import type { ListedStandard, StandardsList } from './standards-list.ts';

/**
 * One row of a state's generated catalog. Its place is a grade or a course's id, or several with
 * spaces between them. A code whose words change with the course has a row for each wording, the
 * general one last.
 */
export type StateRow = readonly [
  code: string,
  subject: StateSubject,
  place: string,
  domain: StandardDomain,
  description: string,
];

/** A state's list: like any other, and it can also be browsed by grade and course. */
export interface StateList extends StandardsList {
  readonly subjects: readonly StateSubject[];
  /** The grades, then the courses, a subject has codes for. */
  readonly choicesFor: (subject: StateSubject) => readonly string[];
  /** The codes of one of those choices, in the documents' order. */
  readonly codesAt: (subject: StateSubject, choice: string) => readonly ListedStandard[];
  readonly courses: readonly ListCourse[];
}

/** English is one subject here, whichever name a form uses for it. */
const subjectOf = (subject: AssistantSubject): StateSubject | null => {
  if (subject === 'english_language') return 'ela';
  return stateSubjects.find((own) => own === subject) ?? null;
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
    for (const each of place.split(' ')) {
      const key = `${subject}|${each}`;
      const own = byPlace.get(key) ?? [];
      if (own.length === 0) byPlace.set(key, own);
      own.push({ code, description, domain });
    }
  }
  const codesAt = (subject: StateSubject, choice: string) =>
    byPlace.get(`${subject}|${choice}`) ?? [];
  const coursesFor = (subject: AssistantSubject, grade: GradeLevel) =>
    coursesOf(courses, subject, grade);

  /** The course asked for, or the only one there is; null while it is not known. */
  const chosen = (subject: AssistantSubject, grade: GradeLevel, course?: string | null) => {
    const own = coursesFor(subject, grade);
    return own.find(({ id }) => id === course) ?? (own.length === 1 ? own[0] : undefined) ?? null;
  };

  const find = (code: string): ListedStandard | null => {
    const row = byCode.get(code);
    return row === undefined ? null : { code, description: row[4], domain: row[3] };
  };

  return {
    name,
    codePattern,
    courses,
    subjects: stateSubjects.filter((subject) => rows.some((row) => row[1] === subject)),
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
      const inCourses = coursesFor(subject, grade).flatMap((c) => codesAt(own, c.id));
      // A code that several courses share is listed once, in its general words.
      const codes = new Set([...codesAt(own, grade), ...inCourses].map(({ code }) => code));
      return [...codes].flatMap((code) => find(code) ?? []);
    },
    find,
    placeFor: (subject, grade, course) => {
      const own = subjectOf(subject);
      if (own === null) return null;
      const place = codesAt(own, grade).length > 0 ? grade : chosen(subject, grade, course)?.id;
      return place === undefined ? null : { subject: own, grade: place };
    },
    placesOf: (code) =>
      rows
        .filter((row) => row[0] === code)
        .flatMap(([, subject, place]) => place.split(' ').map((grade) => ({ subject, grade }))),
  };
}

/** The one course a code belongs to; null for a code written by grade or for several courses. */
export function courseOfCode(list: StateList, code: string): ListCourse | null {
  const places = list.placesOf(code);
  const [place] = places;
  if (place === undefined || places.length > 1 || isGradeLevel(place.grade)) return null;
  return list.courses.find(({ id }) => id === place.grade) ?? null;
}
