import { describe, expect, it } from 'vitest';
import type { ClassId, SchoolId, StudentId, StudyHelperTurnId } from '@thp/domain';
import type { StudyHelperSettingsRepository, StudyHelperTurnRepository } from '@thp/ports';
import { aHelperTurn, someHelperSettings } from '../fixtures.ts';

export interface StudyHelperRepositories {
  readonly settings: StudyHelperSettingsRepository;
  readonly turns: StudyHelperTurnRepository;
}

/**
 * Shared suite for the study helper's settings and questions. Fixtures use class-1 and
 * student-1, student-one and student-two, so Postgres tests seed them.
 */
export function studyHelperContract(name: string, make: () => StudyHelperRepositories): void {
  const school = 'school-a' as SchoolId;
  const classId = 'class-1' as ClassId;
  const ask = (id: string, at: string, studentId = 'student-1') =>
    aHelperTurn({
      id: id as StudyHelperTurnId,
      schoolId: school,
      studentId: studentId as StudentId,
      createdAt: new Date(at),
    });

  describe(`${name} (StudyHelperSettingsRepository)`, () => {
    it('saves a class’s settings and finds them only in its own school', async () => {
      const { settings } = make();
      const saved = someHelperSettings({ schoolId: school });
      await settings.save(saved);
      expect(await settings.find(school, classId)).toEqual(saved);
      expect(await settings.find('school-b' as SchoolId, classId)).toBeNull();
      expect(await settings.find(school, 'class-9' as ClassId)).toBeNull();

      const changed = {
        ...saved,
        enabled: false,
        dailyLimit: 5,
        offStudents: ['student-one' as StudentId],
        timeZone: 'UTC',
        updatedAt: new Date('2026-12-18T15:00:00Z'),
      };
      await settings.save(changed);
      expect(await settings.find(school, classId)).toEqual(changed);
    });
  });

  describe(`${name} (StudyHelperTurnRepository)`, () => {
    it('hands out the oldest waiting question once, and keeps the reply', async () => {
      const { turns } = make();
      await turns.enqueue(ask('turn-2', '2026-12-17T15:02:00Z'));
      await turns.enqueue(ask('turn-1', '2026-12-17T15:01:00Z'));
      await turns.enqueue(ask('turn-3', '2026-12-17T15:03:00Z'));

      expect((await turns.claimNext())?.id).toBe('turn-1');
      expect((await turns.claimNext())?.id).toBe('turn-2');
      expect((await turns.claimNext())?.id).toBe('turn-3');
      expect(await turns.claimNext()).toBeNull();

      await turns.answer('turn-1' as StudyHelperTurnId, 'help', 'What does the bottom number say?');
      await turns.answer('turn-2' as StudyHelperTurnId, 'concern', null);
      await turns.fail('turn-3' as StudyHelperTurnId);
      const all = await turns.listByClass(school, classId);
      expect(all.map((t) => [t.id, t.status, t.kind, t.reply])).toEqual([
        ['turn-1', 'answered', 'help', 'What does the bottom number say?'],
        ['turn-2', 'answered', 'concern', null],
        ['turn-3', 'failed', null, null],
      ]);
      expect(all[0]).toEqual({
        ...ask('turn-1', '2026-12-17T15:01:00Z'),
        status: 'answered',
        kind: 'help',
        reply: 'What does the bottom number say?',
      });
    });

    it('lists one student’s questions since a time, oldest first, in their school only', async () => {
      const { turns } = make();
      await turns.enqueue(ask('turn-old', '2026-12-15T15:00:00Z'));
      await turns.enqueue(ask('turn-b', '2026-12-17T16:00:00Z'));
      await turns.enqueue(ask('turn-a', '2026-12-17T15:00:00Z'));
      await turns.enqueue(ask('turn-other', '2026-12-17T15:30:00Z', 'student-one'));

      const since = new Date('2026-12-16T00:00:00Z');
      const mine = await turns.listForStudent(school, 'student-1' as StudentId, since);
      expect(mine.map((t) => t.id)).toEqual(['turn-a', 'turn-b']);
      expect(
        await turns.listForStudent('school-b' as SchoolId, 'student-1' as StudentId, since),
      ).toEqual([]);
      expect((await turns.listByClass(school, classId)).map((t) => t.id)).toEqual([
        'turn-old',
        'turn-a',
        'turn-other',
        'turn-b',
      ]);
      expect(await turns.listByClass('school-b' as SchoolId, classId)).toEqual([]);
    });

    it('deletes questions asked before a cutoff', async () => {
      const { turns } = make();
      await turns.enqueue(ask('turn-old', '2025-12-01T15:00:00Z'));
      await turns.enqueue(ask('turn-new', '2026-12-17T15:00:00Z'));

      expect(await turns.deleteBefore(new Date('2025-12-17T15:00:00Z'))).toBe(1);
      expect((await turns.listByClass(school, classId)).map((t) => t.id)).toEqual(['turn-new']);
    });
  });
}
