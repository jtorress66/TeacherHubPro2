import type {
  AssistantSubject,
  CourseOutlineDraft,
  CourseOutlineRequest,
  GradeLevel,
  ImageContentType,
  Language,
  LessonWriting,
  Result,
  StandardsBook,
} from '@thp/domain';
import type { DraftError } from './lesson-plan-drafter.ts';

/** Suggests a course's units and lessons, each with real codes of the chosen list. */
export interface CourseOutlineWriter {
  write(
    request: CourseOutlineRequest & { readonly book: StandardsBook },
  ): Promise<Result<CourseOutlineDraft, DraftError>>;
}

/** What a lesson's writer is told: the course and the lesson, never a class or a student. */
export interface CourseLessonRequest {
  readonly courseTitle: string;
  readonly unitTitle: string;
  readonly subject: AssistantSubject;
  readonly grade: GradeLevel;
  readonly language: Language;
  readonly title: string;
  readonly objective: string | null;
  readonly minutes: number;
  readonly standards: readonly { readonly code: string; readonly description: string | null }[];
  /** The titles of the lessons before it, to build on. */
  readonly before: readonly string[];
}

/** Writes one lesson: its reading, the pictures it needs and practice questions. */
export interface CourseLessonWriter {
  write(request: CourseLessonRequest): Promise<Result<LessonWriting, DraftError>>;
}

export interface DrawnPicture {
  readonly bytes: Uint8Array;
  readonly contentType: ImageContentType;
}

export interface PictureMakerError {
  /** `refused`: the service will not draw this scene. */
  readonly code: 'refused' | 'rate_limited' | 'unavailable' | 'invalid_request';
}

/** Draws an illustration of a scene, with no words in it. */
export interface PictureMaker {
  draw(request: { readonly scene: string }): Promise<Result<DrawnPicture, PictureMakerError>>;
}
