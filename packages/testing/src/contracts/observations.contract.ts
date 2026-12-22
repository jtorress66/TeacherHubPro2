import { describe, expect, it } from 'vitest';
import type { LocalDate, ObservationId, SchoolId, StudentId, UserId } from '@thp/domain';
import type { ObservationRepository } from '@thp/ports';
import { anObservation } from '../fixtures.ts';

const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;
const student = 'student-1' as StudentId;
const author = 'teacher-1' as UserId;
const colleague = 'teacher-2' as UserId;

/**
 * Shared suite for the observation log. Fixtures use student-1, teacher-1 and teacher-2 in
 * school-a, so Postgres tests seed those parents.
 */
export function observationRepositoryContract(
  name: string,
  make: () => ObservationRepository,
): void {
  const entry = (id: string, seenOn: string, authorId: UserId = author) =>
    anObservation({
      id: id as ObservationId,
      schoolId: schoolA,
      studentId: student,
      authorId,
      seenOn: seenOn as LocalDate,
    });

  describe(`${name} (ObservationRepository)`, () => {
    it("lists the author's entries, the latest day first, never a colleague's or another school's", async () => {
      const repo = make();
      const older = entry('o1', '2026-12-01');
      const newer = entry('o2', '2026-12-15');
      await repo.save(newer);
      await repo.save(older);
      await repo.save(entry('o3', '2026-12-10', colleague));

      expect(await repo.listFor(schoolA, student, author)).toEqual([newer, older]);
      expect(await repo.listFor(schoolB, student, author)).toEqual([]);
      expect(await repo.listFor(schoolA, 'student-9' as StudentId, author)).toEqual([]);
    });

    it('lists entries of the same day by when they were written, the latest first', async () => {
      const repo = make();
      const day = entry('o1', '2026-12-01');
      const first = { ...day, writtenAt: new Date('2026-12-01T09:00:00Z') };
      const second = {
        ...day,
        id: 'o2' as ObservationId,
        writtenAt: new Date('2026-12-01T14:00:00Z'),
      };
      await repo.save(first);
      await repo.save(second);
      expect(await repo.listFor(schoolA, student, author)).toEqual([second, first]);
    });

    it('keeps every part, with or without the optional ones, and saves changes', async () => {
      const repo = make();
      const full = entry('o1', '2026-12-01');
      await repo.save(full);
      expect(await repo.find(schoolA, full.id, author)).toEqual(full);
      const bare = { ...full, setting: null, detail: null, tried: null, helped: null };
      await repo.save(bare);
      expect(await repo.find(schoolA, full.id, author)).toEqual(bare);
    });

    it('opens and deletes an entry only for its author, in the school', async () => {
      const repo = make();
      const mine = entry('o1', '2026-12-01');
      await repo.save(mine);
      expect(await repo.find(schoolA, mine.id, colleague)).toBeNull();
      expect(await repo.find(schoolB, mine.id, author)).toBeNull();
      expect(await repo.delete(schoolA, mine.id, colleague)).toBe(false);
      expect(await repo.delete(schoolB, mine.id, author)).toBe(false);
      expect(await repo.delete(schoolA, mine.id, author)).toBe(true);
      expect(await repo.listFor(schoolA, student, author)).toEqual([]);
    });
  });
}
