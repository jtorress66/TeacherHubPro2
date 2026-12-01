import { describe, expect, it } from 'vitest';
import {
  createStudentContacts,
  type SchoolId,
  type StudentContacts,
  type StudentId,
} from '@thp/domain';
import type { StudentContactsRepository } from '@thp/ports';

/** Uses the shared fixtures: student-1, student-one and student-two in school-a. */
const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;

function contacts(studentId: string, name: string, day: number): StudentContacts {
  const made = createStudentContacts({
    schoolId: schoolA,
    studentId: studentId as StudentId,
    form: {
      guardians: [
        {
          name,
          relationship: 'mother',
          email: 'maria@example.com',
          cellPhone: '787-555-0100',
          workPhone: '',
          canPickUp: true,
        },
      ],
      emergency: [{ name: 'Rosa Díaz', relationship: 'grandparent', phone: '787-555-0199' }],
    },
    updatedAt: new Date(Date.UTC(2026, 11, day, 12)),
  });
  if (!made.ok) throw new Error('bad fixture');
  return made.value;
}

export function studentContactsRepositoryContract(
  name: string,
  make: () => StudentContactsRepository | Promise<StudentContactsRepository>,
): void {
  describe(`${name} (StudentContactsRepository contract)`, () => {
    it('keeps a student’s contacts, and replaces them on the next save', async () => {
      const repo = await make();
      expect(await repo.find(schoolA, 'student-1' as StudentId)).toBeNull();
      await repo.save(contacts('student-1', 'María Rivera', 1));
      const changed = contacts('student-1', 'María L. Rivera', 2);
      await repo.save(changed);
      expect(await repo.find(schoolA, 'student-1' as StudentId)).toEqual(changed);
    });

    it('finds several students’ contacts, only in their own school', async () => {
      const repo = await make();
      await repo.save(contacts('student-one', 'Ana', 1));
      await repo.save(contacts('student-two', 'Bea', 1));
      const ids = ['student-one', 'student-two', 'student-1'] as StudentId[];
      const found = await repo.findMany(schoolA, ids);
      expect(found.map((c) => c.guardians[0]?.name).sort()).toEqual(['Ana', 'Bea']);
      expect(await repo.findMany(schoolA, [])).toEqual([]);
      expect(await repo.findMany(schoolB, ids)).toEqual([]);
      expect(await repo.find(schoolB, 'student-one' as StudentId)).toBeNull();
    });

    it('removes a student’s contacts only in their school', async () => {
      const repo = await make();
      await repo.save(contacts('student-one', 'Ana', 1));
      await repo.remove(schoolB, 'student-one' as StudentId);
      expect(await repo.find(schoolA, 'student-one' as StudentId)).not.toBeNull();
      await repo.remove(schoolA, 'student-one' as StudentId);
      expect(await repo.find(schoolA, 'student-one' as StudentId)).toBeNull();
    });
  });
}
