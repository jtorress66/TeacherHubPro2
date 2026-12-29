import type { CourseOutlineDraft, CourseOutlineRequest, LessonWriting } from '@thp/domain';
import type { CourseLessonRequest } from '@thp/ports';
import { languageEvidence } from '../drafting/language.ts';

export const outlineMetrics = ['structure', 'language', 'standards', 'focus'] as const;
export type OutlineMetric = (typeof outlineMetrics)[number];
export type OutlineScores = Readonly<Record<OutlineMetric, number>>;

export const courseLessonMetrics = ['structure', 'language', 'focus', 'pictures'] as const;
export type CourseLessonMetric = (typeof courseLessonMetrics)[number];
export type CourseLessonScores = Readonly<Record<CourseLessonMetric, number>>;

const share = (words: string, wanted: readonly string[]): number => {
  if (wanted.length === 0) return 1;
  const lower = words.toLowerCase();
  return wanted.filter((word) => lower.includes(word.toLowerCase())).length / wanted.length;
};

const isIn = (words: string, language: string): number => {
  const evidence = languageEvidence(words);
  return evidence.hits === 0 || evidence.language === language ? 1 : 0;
};

/**
 * Scores an outline: the size asked for, in the teacher's language, about the course, and with a
 * code of the list on each lesson (`listed` is whether the list has any).
 */
export function scoreOutline(
  request: CourseOutlineRequest,
  expected: { readonly mentions: readonly string[]; readonly listed: boolean },
  outline: CourseOutlineDraft | null,
): OutlineScores {
  if (outline === null) return { structure: 0, language: 0, standards: 0, focus: 0 };
  const lessons = outline.units.flatMap((unit) => unit.lessons);
  const words = [
    outline.description ?? '',
    ...outline.units.map((unit) => unit.title),
    ...lessons.flatMap((lesson) => [lesson.title, lesson.objective ?? '']),
  ].join('\n');
  const withCodes = lessons.filter((lesson) => lesson.standards.length > 0).length;
  return {
    structure: lessons.length === request.units * request.lessonsPerUnit ? 1 : 0,
    language: isIn(words, request.language),
    standards: expected.listed ? withCodes / lessons.length : withCodes === 0 ? 1 : 0,
    focus: share(words, expected.mentions),
  };
}

/** The words of a written lesson. */
export const writtenWords = (writing: LessonWriting): string =>
  [
    ...writing.parts.map((part) => (part.kind === 'text' ? part.text : part.picture.alt)),
    ...writing.checks.flatMap((check) => [check.prompt, ...check.options]),
  ].join('\n');

/** Scores a lesson: it came back, in the teacher's language, on its topic, illustrated. */
export function scoreCourseLesson(
  request: CourseLessonRequest,
  mentions: readonly string[],
  writing: LessonWriting | null,
): CourseLessonScores {
  if (writing === null) return { structure: 0, language: 0, focus: 0, pictures: 0 };
  const words = writtenWords(writing);
  return {
    structure: 1,
    language: isIn(words, request.language),
    focus: share(words, mentions),
    pictures: writing.parts.some(
      (part) => part.kind === 'picture' && part.picture.figure.kind === 'wanted',
    )
      ? 1
      : 0,
  };
}
