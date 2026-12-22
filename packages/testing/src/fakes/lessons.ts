import {
  blankSlide,
  createLessonSession,
  joinLesson,
  type ClassId,
  type LessonParticipant,
  type LessonParticipantId,
  type LessonResponse,
  type LessonSession,
  type LessonSessionId,
  type LessonSessionInput,
  type PresentationId,
  type SchoolId,
  type Slide,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type {
  LessonParticipantRepository,
  LessonResponseRepository,
  LessonSessionRepository,
} from '@thp/ports';
import { unwrap } from '../unwrap.ts';
import { InMemoryScopedRepository } from './repositories.ts';

/** A poll on the second slide, a quick check on the third. */
export const lessonSlides: readonly Slide[] = [
  blankSlide('title', 'Volcanoes'),
  {
    ...blankSlide('content', 'Warm-up'),
    activity: { kind: 'poll', prompt: 'Seen a volcano?', options: ['Yes', 'No'] },
  },
  {
    ...blankSlide('content', 'Check'),
    activity: {
      kind: 'quick_check',
      prompt: 'Lava is…',
      options: ['Cold rock', 'Melted rock'],
      answer: 1,
    },
  },
];

export const aLessonSession = (overrides: Partial<LessonSessionInput> = {}): LessonSession =>
  unwrap(
    createLessonSession({
      id: 'lesson-1' as LessonSessionId,
      schoolId: 'school-a' as SchoolId,
      teacherId: 'teacher-1' as UserId,
      presentationId: null,
      classId: 'class-1' as ClassId,
      title: 'Volcanoes',
      theme: 'ocean',
      language: null,
      slides: lessonSlides,
      pin: '583014',
      createdAt: new Date('2026-12-11T14:00:00Z'),
      ...overrides,
    }),
  );

export const aLessonParticipant = (
  overrides: Partial<LessonParticipant> = {},
): LessonParticipant => ({
  ...unwrap(
    joinLesson({
      id: 'participant-1' as LessonParticipantId,
      schoolId: 'school-a' as SchoolId,
      sessionId: 'lesson-1' as LessonSessionId,
      studentId: 'student-1' as StudentId,
      firstName: 'Ana',
      tokenHash: 'hash-1',
      joinedAt: new Date('2026-12-11T14:01:00Z'),
    }),
  ),
  ...overrides,
});

export const aLessonResponse = (overrides: Partial<LessonResponse> = {}): LessonResponse => ({
  schoolId: 'school-a' as SchoolId,
  sessionId: 'lesson-1' as LessonSessionId,
  participantId: 'participant-1' as LessonParticipantId,
  slide: 1,
  answer: { kind: 'choice', choice: 0 },
  hidden: false,
  answeredAt: new Date('2026-12-11T14:02:00Z'),
  ...overrides,
});

const newestFirst = (a: LessonSession, b: LessonSession) =>
  b.createdAt.getTime() - a.createdAt.getTime();

export class InMemoryLessonSessionRepository
  extends InMemoryScopedRepository<LessonSession>
  implements LessonSessionRepository
{
  findOpenByPin(pin: string): Promise<LessonSession | null> {
    return this.findWhere((row) => row.pin === pin && row.status !== 'ended');
  }

  async listOpenByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly LessonSession[]> {
    const rows = await this.listWhere(
      schoolId,
      (row) => row.classId === classId && row.status !== 'ended',
    );
    return [...rows].sort(newestFirst);
  }

  async listByPresentation(
    schoolId: SchoolId,
    presentationId: PresentationId,
  ): Promise<readonly LessonSession[]> {
    const rows = await this.listWhere(schoolId, (row) => row.presentationId === presentationId);
    return [...rows].sort(newestFirst);
  }
}

export class InMemoryLessonParticipantRepository
  extends InMemoryScopedRepository<LessonParticipant>
  implements LessonParticipantRepository
{
  /** One active seat per student and lesson, as the database enforces. */
  override save(participant: LessonParticipant): Promise<void> {
    const taken = [...this.rows.values()].some(
      (row) =>
        row.id !== participant.id &&
        row.sessionId === participant.sessionId &&
        row.studentId === participant.studentId &&
        row.removedAt === null &&
        participant.removedAt === null,
    );
    if (taken) return Promise.reject(new Error('This student has already joined'));
    return super.save(participant);
  }

  async listBySession(
    schoolId: SchoolId,
    sessionId: LessonSessionId,
  ): Promise<readonly LessonParticipant[]> {
    const rows = await this.listWhere(schoolId, (row) => row.sessionId === sessionId);
    return [...rows].sort((a, b) => a.joinedAt.getTime() - b.joinedAt.getTime());
  }

  deleteBySession(schoolId: SchoolId, sessionId: LessonSessionId): Promise<void> {
    for (const row of this.rows.values()) {
      if (row.schoolId === schoolId && row.sessionId === sessionId) this.rows.delete(row.id);
    }
    return Promise.resolve();
  }
}

const sameSeat = (a: LessonResponse, b: LessonResponse) =>
  a.sessionId === b.sessionId && a.participantId === b.participantId && a.slide === b.slide;

export class InMemoryLessonResponseRepository implements LessonResponseRepository {
  private rows: LessonResponse[] = [];

  save(response: LessonResponse): Promise<void> {
    this.rows = [...this.rows.filter((row) => !sameSeat(row, response)), response];
    return Promise.resolve();
  }

  listBySession(
    schoolId: SchoolId,
    sessionId: LessonSessionId,
  ): Promise<readonly LessonResponse[]> {
    return Promise.resolve(
      this.rows
        .filter((row) => row.schoolId === schoolId && row.sessionId === sessionId)
        .sort((a, b) => a.slide - b.slide || a.answeredAt.getTime() - b.answeredAt.getTime()),
    );
  }

  deleteBySession(schoolId: SchoolId, sessionId: LessonSessionId): Promise<void> {
    this.rows = this.rows.filter((row) => row.schoolId !== schoolId || row.sessionId !== sessionId);
    return Promise.resolve();
  }
}
