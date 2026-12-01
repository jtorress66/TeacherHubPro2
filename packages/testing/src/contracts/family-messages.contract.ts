import { describe, expect, it } from 'vitest';
import {
  createFamilyMessage,
  type ClassId,
  type FamilyMessageId,
  type MessageSide,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type { FamilyMessageRepository } from '@thp/ports';

/** Uses the shared fixtures: teacher-1, class-1, student-1 and student-one in school-a. */
const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;
const student = 'student-1' as StudentId;
const at = (minute: number) => new Date(Date.UTC(2026, 10, 30, 15, minute));

function message(id: string, from: MessageSide, minute: number, studentId = 'student-1') {
  const made = createFamilyMessage({
    id: id as FamilyMessageId,
    schoolId: schoolA,
    studentId: studentId as StudentId,
    classId: 'class-1' as ClassId,
    from,
    authorId: from === 'staff' ? ('teacher-1' as UserId) : null,
    body: `Message ${id}`,
    sentAt: at(minute),
  });
  if (!made.ok) throw new Error('bad fixture');
  return made.value;
}

export function familyMessageRepositoryContract(
  name: string,
  make: () => FamilyMessageRepository,
): void {
  describe(`${name} (FamilyMessageRepository contract)`, () => {
    it('keeps a student’s conversation oldest first, in its own school only', async () => {
      const repo = make();
      const reply = message('m2', 'staff', 5);
      const first = message('m1', 'family', 1);
      const other = message('m3', 'family', 3, 'student-one');
      for (const m of [reply, other, first]) await repo.save(m);

      expect(await repo.listByStudent(schoolA, student)).toEqual([first, reply]);
      expect(await repo.listBySchool(schoolA)).toEqual([first, other, reply]);
      expect(await repo.listByStudent(schoolB, student)).toEqual([]);
      expect(await repo.listBySchool(schoolB)).toEqual([]);
    });

    it('marks only one side’s unread messages as read, once', async () => {
      const repo = make();
      await repo.save(message('m1', 'family', 1));
      await repo.save(message('m2', 'family', 2));
      await repo.save(message('m3', 'staff', 3));
      await repo.markRead(schoolA, student, 'family', at(10));
      await repo.markRead(schoolA, student, 'family', at(20));
      await repo.markRead(schoolB, student, 'staff', at(20));

      const read = await repo.listByStudent(schoolA, student);
      expect(read.map((m) => [m.id, m.readAt])).toEqual([
        ['m1', at(10)],
        ['m2', at(10)],
        ['m3', null],
      ]);
    });

    it('deletes a student’s conversation only', async () => {
      const repo = make();
      await repo.save(message('m1', 'family', 1));
      await repo.save(message('m2', 'family', 2, 'student-one'));
      await repo.removeByStudent(schoolB, student);
      expect(await repo.listByStudent(schoolA, student)).toHaveLength(1);
      await repo.removeByStudent(schoolA, student);
      expect(await repo.listByStudent(schoolA, student)).toEqual([]);
      expect(await repo.listBySchool(schoolA)).toHaveLength(1);
    });
  });
}
