import { describe, expect, it } from 'vitest';
import type { MapBasis, SchoolId, StandardsSchedule } from '@thp/domain';
import type { StandardsScheduleRepository } from '@thp/ports';

const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;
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
const schedule = (changes: Partial<StandardsSchedule> = {}): StandardsSchedule => ({
  schoolId: schoolA,
  basis: fractions,
  firstMonth: 8,
  months: { 'A.1': 9, 'A.2': 1 },
  ...changes,
});

/** Shared suite for school schedules. Fixtures use school-a and school-b. */
export function standardsScheduleRepositoryContract(
  name: string,
  make: () => StandardsScheduleRepository,
): void {
  describe(`${name} (StandardsScheduleRepository)`, () => {
    it('has none until one is saved, then keeps every part of it', async () => {
      const repo = make();
      expect(await repo.find(schoolA, fractions)).toBeNull();
      await repo.save(schedule());
      await repo.save(schedule({ basis: algebra, months: { 'B.1': 10 } }));
      expect(await repo.find(schoolA, fractions)).toEqual(schedule());
      expect(await repo.find(schoolA, algebra)).toEqual(
        schedule({ basis: algebra, months: { 'B.1': 10 } }),
      );
    });

    it('replaces the whole schedule when it is saved again', async () => {
      const repo = make();
      await repo.save(schedule());
      await repo.save(schedule({ firstMonth: 9, months: { 'A.2': 3 } }));
      expect(await repo.find(schoolA, fractions)).toEqual(
        schedule({ firstMonth: 9, months: { 'A.2': 3 } }),
      );
      expect(await repo.listBySchool(schoolA)).toHaveLength(1);
    });

    it('lists and removes only the school’s own', async () => {
      const repo = make();
      await repo.save(schedule());
      await repo.save(schedule({ basis: algebra }));
      await repo.save(schedule({ schoolId: schoolB, months: { 'A.1': 5 } }));
      const own = await repo.listBySchool(schoolA);
      expect(own.map(({ basis }) => basis)).toEqual([fractions, algebra]);
      await repo.remove(schoolA, fractions);
      expect(await repo.find(schoolA, fractions)).toBeNull();
      expect(await repo.find(schoolA, algebra)).not.toBeNull();
      expect(await repo.find(schoolB, fractions)).toMatchObject({ months: { 'A.1': 5 } });
    });
  });
}
