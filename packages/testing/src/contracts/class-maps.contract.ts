import { describe, expect, it } from 'vitest';
import type { ClassId, LocalDate, MapBasis, SchoolId } from '@thp/domain';
import type { ClassMapRepository } from '@thp/ports';

const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;
const first = 'class-1' as ClassId;
const second = 'class-2' as ClassId;
const fractions: MapBasis = {
  standardsList: 'common_core',
  subject: 'math',
  grade: '4',
  course: null,
};
const algebra: MapBasis = {
  standardsList: 'texas',
  subject: 'math',
  grade: '9',
  course: 'Algebra1',
};
const taught = (code: string, day: string) => ({ code, taughtOn: day as LocalDate });

/** Shared suite for class maps. Fixtures use class-1 and class-2 in school-a. */
export function classMapRepositoryContract(name: string, make: () => ClassMapRepository): void {
  describe(`${name} (ClassMapRepository)`, () => {
    it('has no map until one is chosen, then keeps every part of the choice', async () => {
      const repo = make();
      expect(await repo.find(schoolA, first)).toBeNull();
      await repo.setBasis(schoolA, first, algebra);
      expect(await repo.find(schoolA, first)).toEqual({
        schoolId: schoolA,
        classId: first,
        basis: algebra,
        taught: [],
        reviews: [],
      });
    });

    it('marks standards as taught, changes a day and takes a mark back', async () => {
      const repo = make();
      await repo.setBasis(schoolA, first, fractions);
      await repo.markTaught(schoolA, first, taught('B.2', '2026-10-02'));
      await repo.markTaught(schoolA, first, taught('A.1', '2026-10-01'));
      await repo.markTaught(schoolA, first, taught('B.2', '2026-10-05'));
      expect((await repo.find(schoolA, first))?.taught).toEqual([
        taught('A.1', '2026-10-01'),
        taught('B.2', '2026-10-05'),
      ]);
      await repo.unmarkTaught(schoolA, first, 'A.1');
      expect((await repo.find(schoolA, first))?.taught).toEqual([taught('B.2', '2026-10-05')]);
    });

    it('keeps the marks when the class follows other standards', async () => {
      const repo = make();
      await repo.setBasis(schoolA, first, fractions);
      await repo.markTaught(schoolA, first, taught('A.1', '2026-10-01'));
      await repo.setBasis(schoolA, first, algebra);
      expect(await repo.find(schoolA, first)).toMatchObject({
        basis: algebra,
        taught: [taught('A.1', '2026-10-01')],
      });
    });

    it('keeps the earlier standards a teacher chose, once each, and takes one back', async () => {
      const repo = make();
      const review = (code: string, earlier: string) => ({ code, earlier });
      await repo.setBasis(schoolA, first, fractions);
      await repo.addReview(schoolA, first, review('B.2', 'A.9'));
      await repo.addReview(schoolA, first, review('A.1', 'A.8'));
      await repo.addReview(schoolA, first, review('A.1', 'A.7'));
      await repo.addReview(schoolA, first, review('A.1', 'A.7'));
      const reviews = async () => (await repo.find(schoolA, first))?.reviews;
      expect(await reviews()).toEqual([
        review('A.1', 'A.7'),
        review('A.1', 'A.8'),
        review('B.2', 'A.9'),
      ]);
      expect((await repo.listBySchool(schoolA))[0]?.reviews).toHaveLength(3);
      await repo.removeReview(schoolB, first, review('A.1', 'A.7'));
      expect(await reviews()).toHaveLength(3);
      await repo.removeReview(schoolA, first, review('A.1', 'A.7'));
      expect(await reviews()).toEqual([review('A.1', 'A.8'), review('B.2', 'A.9')]);
    });

    it('lists the school’s maps, each with its own marks, and never another school’s', async () => {
      const repo = make();
      await repo.setBasis(schoolA, first, fractions);
      await repo.setBasis(schoolA, second, algebra);
      await repo.markTaught(schoolA, second, taught('A.1', '2026-10-01'));
      const all = await repo.listBySchool(schoolA);
      expect(all.map((map) => [map.classId, map.taught.length])).toEqual([
        [first, 0],
        [second, 1],
      ]);
      expect(await repo.listBySchool(schoolB)).toEqual([]);
      expect(await repo.find(schoolB, first)).toBeNull();
      await repo.unmarkTaught(schoolB, second, 'A.1');
      expect((await repo.find(schoolA, second))?.taught).toHaveLength(1);
    });
  });
}
