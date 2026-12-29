import type { LessonCheck } from '../learning/learning-path.ts';
import type { AssistantSubject } from '../assistant/content-request.ts';
import type { ClassId, CourseId } from '../shared/ids.ts';
import type { Language } from '../shared/language.ts';
import type { GradeLevel } from '../standards/common-core.ts';
import type { Diagram } from './diagram.ts';
import type { Course, LessonDraft, LessonPart } from './course.ts';
import { lessonsOf } from './course.ts';

/** A picture as the AI asks for it: a diagram the app draws, or a scene to illustrate. */
export interface WrittenPicture {
  readonly figure:
    | { readonly kind: 'diagram'; readonly diagram: Diagram }
    | { readonly kind: 'wanted'; readonly scene: string };
  readonly alt: string;
  readonly caption: string | null;
}

/** A lesson as the AI writes it, before its pieces have ids. */
export interface LessonWriting {
  readonly parts: readonly (
    | { readonly kind: 'text'; readonly text: string }
    | { readonly kind: 'picture'; readonly picture: WrittenPicture }
  )[];
  readonly checks: readonly LessonCheck[];
}

/** What comes with a lesson the AI writes: always an illustration, and a diagram when it helps. */
export const lessonPictureLimits = { diagrams: 1, illustrations: 1 } as const;

/** The writing with an id for each piece, ready to put in the lesson. */
export function draftFrom(writing: LessonWriting, nextId: () => string): LessonDraft {
  const parts = writing.parts.map((part): LessonPart =>
    part.kind === 'text'
      ? { id: nextId(), kind: 'text', text: part.text }
      : {
          id: nextId(),
          kind: 'picture',
          picture: { id: nextId(), credit: null, ...part.picture },
        },
  );
  return { parts, checks: writing.checks.map((check) => ({ ...check, picture: null })) };
}

/** A course in a teacher's list. */
export interface CourseSummary {
  readonly id: CourseId;
  readonly title: string;
  readonly subject: AssistantSubject;
  readonly grade: GradeLevel;
  readonly language: Language;
  readonly lessons: number;
  /** Lessons the teacher said are ready. */
  readonly ready: number;
  readonly classIds: readonly ClassId[];
  readonly updatedAt: Date;
}

export function courseSummary(course: Course): CourseSummary {
  const lessons = lessonsOf(course);
  const { id, title, subject, grade, language, classIds, updatedAt } = course;
  return {
    id,
    title,
    subject,
    grade,
    language,
    lessons: lessons.length,
    ready: lessons.filter((lesson) => lesson.ready).length,
    classIds,
    updatedAt,
  };
}
