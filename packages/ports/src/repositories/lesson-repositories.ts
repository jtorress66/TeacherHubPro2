import type {
  ClassId,
  LessonParticipant,
  LessonResponse,
  LessonSession,
  LessonSessionId,
  PresentationId,
  SchoolId,
} from '@thp/domain';
import type { Deletable, ScopedRepository } from './scoped-repository.ts';

/** Presentations shown live to a class. */
export interface LessonSessionRepository
  extends ScopedRepository<LessonSession>, Deletable<LessonSession> {
  /** Unscoped on purpose: a student's device knows only the PIN. Open lessons only. */
  findOpenByPin(pin: string): Promise<LessonSession | null>;
  /** A class's sessions still open, newest first. */
  listOpenByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly LessonSession[]>;
  /** Newest first. */
  listByPresentation(
    schoolId: SchoolId,
    presentationId: PresentationId,
  ): Promise<readonly LessonSession[]>;
}

/** The roster students who joined a lesson; one active seat per student. */
export interface LessonParticipantRepository extends ScopedRepository<LessonParticipant> {
  /** Joined first, first. */
  listBySession(
    schoolId: SchoolId,
    sessionId: LessonSessionId,
  ): Promise<readonly LessonParticipant[]>;
  deleteBySession(schoolId: SchoolId, sessionId: LessonSessionId): Promise<void>;
}

/** One answer per student and slide: saving again replaces it. */
export interface LessonResponseRepository {
  save(response: LessonResponse): Promise<void>;
  /** By slide, then by when it was answered. */
  listBySession(schoolId: SchoolId, sessionId: LessonSessionId): Promise<readonly LessonResponse[]>;
  deleteBySession(schoolId: SchoolId, sessionId: LessonSessionId): Promise<void>;
}
