import type { AssistantSubject } from '../assistant/content-request.ts';
import { standardSubjects, type GradeLevel } from './common-core.ts';

/** What a state's list can have codes for: the main subjects, and technology (computer science). */
export const stateSubjects = [...standardSubjects, 'technology'] as const;
export type StateSubject = (typeof stateSubjects)[number];

/** A high school course of a list that writes its standards by course instead of by grade. */
export interface ListCourse {
  /** How the list's codes name it: "Algebra1" in TEKS.Math.Algebra1.2.A. */
  readonly id: string;
  readonly name: string;
  readonly subject: StateSubject;
  /** The grades a class of it can be in. */
  readonly grades: readonly GradeLevel[];
}

/** The courses a subject and grade are split into. English has one name here. */
export const coursesOf = (
  courses: readonly ListCourse[],
  subject: AssistantSubject,
  grade: GradeLevel,
): readonly ListCourse[] => {
  const own = subject === 'english_language' ? 'ela' : subject;
  return courses.filter((c) => c.subject === own && c.grades.includes(grade));
};
