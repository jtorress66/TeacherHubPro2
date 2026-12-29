import type {
  CourseAttemptId,
  CourseId,
  CourseLessonId,
  SchoolId,
  StudentId,
} from '../shared/ids.ts';
import type { Correction } from '../learning/lesson-attempt.ts';
import { readyLessons, type Course, type CourseCheck, type CourseLesson } from './course.ts';

/**
 * A lesson a student finished: their answers to its questions, or none when it has no questions.
 * Practice only: it never becomes a grade. Retries are kept.
 */
export interface CourseAttempt {
  readonly id: CourseAttemptId;
  readonly schoolId: SchoolId;
  readonly courseId: CourseId;
  readonly lessonId: CourseLessonId;
  readonly studentId: StudentId;
  /** The chosen option per question; null where none was chosen. */
  readonly answers: readonly (number | null)[];
  readonly score: number;
  /** How many questions there were. */
  readonly total: number;
  readonly at: Date;
}

export interface CourseCheckScore {
  readonly score: number;
  readonly total: number;
  readonly answers: readonly (number | null)[];
  readonly corrections: readonly Correction[];
}

const optionIndex = (value: unknown, options: number): number | null =>
  typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < options
    ? value
    : null;

/** Scores what the browser sent; anything missing or malformed counts as wrong. */
export function scoreCourseChecks(
  checks: readonly CourseCheck[],
  sent: readonly unknown[],
): CourseCheckScore {
  const answers = checks.map((check, i) => optionIndex(sent[i], check.options.length));
  const corrections = checks.flatMap((check, i) =>
    answers[i] === check.answer
      ? []
      : [{ check: i, answer: check.answer, right: check.options[check.answer] ?? '' }],
  );
  return {
    score: checks.length - corrections.length,
    total: checks.length,
    answers,
    corrections,
  };
}

/** A score as a percentage; null for a lesson without questions. */
export const courseAttemptPercent = (
  attempt: Pick<CourseAttempt, 'score' | 'total'>,
): number | null =>
  attempt.total === 0 ? null : Math.round((attempt.score / attempt.total) * 100);

export interface CourseLessonProgress {
  readonly lesson: CourseLesson;
  readonly done: boolean;
  /** The best score so far; null before the first, or without questions. */
  readonly best: number | null;
  /** It waits for the lesson before it. */
  readonly locked: boolean;
}

export interface CourseProgress {
  readonly lessons: readonly CourseLessonProgress[];
  readonly done: number;
  readonly total: number;
  /** Where to go on: the first open lesson not finished yet; null when all are. */
  readonly next: CourseLesson | null;
  readonly average: number | null;
  readonly lastActivity: Date | null;
}

/**
 * How far one student is in a course, over the lessons students can see. In a course taken in
 * order, a lesson opens once every one before it is finished; a finished lesson stays open.
 */
export function courseProgress(
  course: Pick<Course, 'units' | 'inOrder'>,
  attempts: readonly CourseAttempt[],
): CourseProgress {
  let allBefore = true;
  const lessons = readyLessons(course).map((lesson): CourseLessonProgress => {
    const own = attempts.filter((attempt) => attempt.lessonId === lesson.id);
    const done = own.length > 0;
    const percents = own.flatMap((attempt) => courseAttemptPercent(attempt) ?? []);
    const locked = course.inOrder && !allBefore && !done;
    allBefore &&= done;
    return { lesson, done, best: percents.length === 0 ? null : Math.max(...percents), locked };
  });
  const bests = lessons.flatMap(({ best }) => best ?? []);
  const seen = new Set(lessons.map(({ lesson }) => lesson.id));
  const dates = attempts.filter((a) => seen.has(a.lessonId)).map((a) => a.at.getTime());
  return {
    lessons,
    done: lessons.filter(({ done }) => done).length,
    total: lessons.length,
    next: lessons.find(({ done, locked }) => !done && !locked)?.lesson ?? null,
    average:
      bests.length === 0 ? null : Math.round(bests.reduce((sum, b) => sum + b, 0) / bests.length),
    lastActivity: dates.length === 0 ? null : new Date(Math.max(...dates)),
  };
}

/** A lesson's average below this, or no lesson finished yet, may mean a student needs help. */
export const courseHelpPercent = 60;
