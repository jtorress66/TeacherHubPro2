import { describe, expect, it } from 'vitest';
import type {
  LessonParticipantId,
  LessonSessionId,
  PresentationId,
  SchoolId,
  StudentId,
} from '@thp/domain';
import type {
  LessonParticipantRepository,
  LessonResponseRepository,
  LessonSessionRepository,
} from '@thp/ports';
import { aLessonParticipant, aLessonResponse, aLessonSession } from '../fakes/lessons.ts';
import { deletableContract, scopedRepositoryContract } from './scoped-repository.contract.ts';

const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;

/** A distinct 6-digit PIN for each sample id. */
const pinFor = (id: string): string =>
  String(
    200_000 + (Array.from(id).reduce((sum, char) => sum * 31 + char.charCodeAt(0), 7) % 700_000),
  );

export interface LessonRepositories {
  readonly sessions: LessonSessionRepository;
  readonly participants: LessonParticipantRepository;
  readonly responses: LessonResponseRepository;
}

/**
 * Shared suites for live lessons, their participants and answers. Fixtures use class-1,
 * teacher-1, student-1 and student-two in school-a, and presentation-1 for listByPresentation;
 * participants and answers belong to lessons lesson-1 and lesson-2, so Postgres tests seed those.
 */
export function lessonRepositoryContract(name: string, make: () => LessonRepositories): void {
  const sessions = {
    make: () => make().sessions,
    sample: (schoolId: SchoolId, id: string) =>
      aLessonSession({ schoolId, id: id as LessonSessionId, pin: pinFor(id) }),
  };
  scopedRepositoryContract(`${name} lessons`, {
    ...sessions,
    change: (session) => ({ ...session, status: 'live' as const, current: 2, showNames: true }),
  });
  deletableContract(`${name} lessons`, sessions);

  describe(`${name} (LessonSessionRepository)`, () => {
    it('finds an open lesson by its PIN, and never an ended one', async () => {
      const repo = make().sessions;
      const open = aLessonSession({ pin: '333333' });
      await repo.save(open);
      expect(await repo.findOpenByPin('333333')).toEqual(open);
      expect(await repo.findOpenByPin('444444')).toBeNull();
      await repo.save({ ...open, status: 'ended', endedAt: new Date('2026-12-11T15:00:00Z') });
      expect(await repo.findOpenByPin('333333')).toBeNull();
    });

    it('lists a presentation’s lessons newest first, only in its school', async () => {
      const repo = make().sessions;
      const presentationId = 'presentation-1' as PresentationId;
      const older = aLessonSession({
        id: 'lesson-1' as LessonSessionId,
        pin: '111112',
        presentationId,
      });
      const newer = aLessonSession({
        id: 'lesson-2' as LessonSessionId,
        pin: '111113',
        presentationId,
        createdAt: new Date('2026-12-11T15:00:00Z'),
      });
      await repo.save(older);
      await repo.save(newer);
      expect(await repo.listByPresentation(schoolA, presentationId)).toEqual([newer, older]);
      expect(await repo.listByPresentation(schoolB, presentationId)).toEqual([]);
    });

    it('lists a class’s open lessons newest first, never ended ones or another school’s', async () => {
      const repo = make().sessions;
      const lesson = (id: string, pin: string, hour: number) =>
        aLessonSession({
          id: id as LessonSessionId,
          pin,
          createdAt: new Date(Date.UTC(2026, 11, 11, hour)),
        });
      const [older, newer, over] = [
        lesson('lesson-1', '111112', 9),
        lesson('lesson-2', '111113', 10),
        lesson('lesson-3', '111114', 11),
      ];
      await repo.save(older);
      await repo.save(newer);
      await repo.save({ ...over, status: 'ended', endedAt: new Date('2026-12-11T15:00:00Z') });
      expect(await repo.listOpenByClass(schoolA, older.classId)).toEqual([newer, older]);
      expect(await repo.listOpenByClass(schoolB, older.classId)).toEqual([]);
    });
  });

  describe(`${name} (LessonParticipantRepository)`, () => {
    it('lists who joined in order, only in the school, and deletes them with the lesson', async () => {
      const { sessions: lessons, participants } = make();
      await lessons.save(aLessonSession({ id: 'lesson-1' as LessonSessionId, pin: '121212' }));
      const ana = aLessonParticipant();
      const ben = aLessonParticipant({
        id: 'participant-2' as LessonParticipantId,
        studentId: 'student-two' as StudentId,
        firstName: 'Ben',
        joinedAt: new Date('2026-12-11T14:03:00Z'),
      });
      await participants.save(ben);
      await participants.save(ana);
      expect(await participants.findById(schoolA, ana.id)).toEqual(ana);
      expect(await participants.findById(schoolB, ana.id)).toBeNull();
      const sessionId = 'lesson-1' as LessonSessionId;
      expect(await participants.listBySession(schoolA, sessionId)).toEqual([ana, ben]);
      expect(await participants.listBySession(schoolB, sessionId)).toEqual([]);
      await participants.deleteBySession(schoolB, sessionId);
      expect(await participants.listBySession(schoolA, sessionId)).toHaveLength(2);
      await participants.deleteBySession(schoolA, sessionId);
      expect(await participants.listBySession(schoolA, sessionId)).toEqual([]);
    });

    it('refuses a second active seat for the same student, but not after removal', async () => {
      const { sessions: lessons, participants } = make();
      await lessons.save(aLessonSession({ id: 'lesson-1' as LessonSessionId, pin: '131313' }));
      const first = aLessonParticipant();
      await participants.save(first);
      const second = aLessonParticipant({ id: 'participant-3' as LessonParticipantId });
      await expect(participants.save(second)).rejects.toThrow();
      await participants.save({ ...first, removedAt: new Date('2026-12-11T14:05:00Z') });
      await participants.save(second);
      expect(await participants.findById(schoolA, second.id)).toEqual(second);
    });
  });

  describe(`${name} (LessonResponseRepository)`, () => {
    it('keeps one answer per student and slide, the latest, listed by slide', async () => {
      const { sessions: lessons, participants, responses } = make();
      await lessons.save(aLessonSession({ id: 'lesson-1' as LessonSessionId, pin: '141414' }));
      await participants.save(aLessonParticipant());
      const later = aLessonResponse({
        slide: 2,
        answer: { kind: 'choice', choice: 1 },
        answeredAt: new Date('2026-12-11T14:04:00Z'),
      });
      const first = aLessonResponse();
      const changed = aLessonResponse({
        answer: { kind: 'choice', choice: 1 },
        hidden: true,
        answeredAt: new Date('2026-12-11T14:03:00Z'),
      });
      await responses.save(later);
      await responses.save(first);
      await responses.save(changed);
      const sessionId = 'lesson-1' as LessonSessionId;
      expect(await responses.listBySession(schoolA, sessionId)).toEqual([changed, later]);
      expect(await responses.listBySession(schoolB, sessionId)).toEqual([]);
    });

    it('keeps every kind of answer as it was given', async () => {
      const { sessions: lessons, participants, responses } = make();
      await lessons.save(aLessonSession({ id: 'lesson-1' as LessonSessionId, pin: '151515' }));
      await participants.save(aLessonParticipant());
      const answers = [
        { kind: 'text', text: 'Lava' },
        {
          kind: 'drawing',
          strokes: [
            [1, 2, 3, 4],
            [5, 6],
          ],
        },
        { kind: 'rating', rating: 3 },
      ] as const;
      const saved = answers.map((answer, slide) => aLessonResponse({ slide, answer }));
      for (const response of saved) await responses.save(response);
      expect(await responses.listBySession(schoolA, 'lesson-1' as LessonSessionId)).toEqual(saved);
      await responses.deleteBySession(schoolA, 'lesson-1' as LessonSessionId);
      expect(await responses.listBySession(schoolA, 'lesson-1' as LessonSessionId)).toEqual([]);
    });
  });
}
