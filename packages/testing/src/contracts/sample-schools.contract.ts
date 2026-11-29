import { describe, expect, it } from 'vitest';
import { startSampleSchool, type SchoolId } from '@thp/domain';
import type { SampleSchoolRepository } from '@thp/ports';

/** Uses the shared fixtures: school-a and school-b. */
const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;
const now = new Date('2026-11-29T15:00:00Z');
const hour = 60 * 60 * 1000;

export function sampleSchoolRepositoryContract(
  name: string,
  make: () => SampleSchoolRepository,
): void {
  describe(`${name} (SampleSchoolRepository contract)`, () => {
    it('finds a sample school and knows a real school is not one', async () => {
      const samples = make();
      const sample = startSampleSchool({ schoolId: schoolA, now });
      await samples.save(sample);

      expect(await samples.find(schoolA)).toEqual(sample);
      expect(await samples.find(schoolB)).toBeNull();
    });

    it('uses AI tries up to the limit and refuses the ones that would pass it', async () => {
      const samples = make();
      await samples.save(startSampleSchool({ schoolId: schoolA, now }));

      expect(await samples.useAiTries(schoolA, 3, 5)).toBe(true);
      expect(await samples.useAiTries(schoolA, 3, 5)).toBe(false);
      expect(await samples.useAiTries(schoolA, 2, 5)).toBe(true);
      expect(await samples.useAiTries(schoolA, 1, 5)).toBe(false);
      expect((await samples.find(schoolA))?.aiTriesUsed).toBe(5);
    });

    it('never gives two tries at once the last one', async () => {
      const samples = make();
      await samples.save(startSampleSchool({ schoolId: schoolA, now }));
      await samples.useAiTries(schoolA, 4, 5);

      const both = await Promise.all([
        samples.useAiTries(schoolA, 1, 5),
        samples.useAiTries(schoolA, 1, 5),
      ]);

      expect(both.filter(Boolean)).toHaveLength(1);
    });

    it('has no tries for a school that is not a sample', async () => {
      const samples = make();

      expect(await samples.useAiTries(schoolB, 1, 5)).toBe(false);
    });

    it('lists every sample school, for the super admin', async () => {
      const samples = make();
      const a = startSampleSchool({ schoolId: schoolA, now });
      const b = startSampleSchool({ schoolId: schoolB, now: new Date(now.getTime() + hour) });
      await samples.save(a);
      await samples.save(b);
      await samples.useAiTries(schoolB, 2, 5);

      expect(await samples.list()).toEqual([a, { ...b, aiTriesUsed: 2 }]);
    });

    it('lists the sample schools that have ended', async () => {
      const samples = make();
      await samples.save(startSampleSchool({ schoolId: schoolA, now }));
      await samples.save(
        startSampleSchool({ schoolId: schoolB, now: new Date(now.getTime() + hour) }),
      );
      const endA = startSampleSchool({ schoolId: schoolA, now }).endsAt;

      expect(await samples.listOver(new Date(endA.getTime() - 1))).toEqual([]);
      expect(await samples.listOver(endA)).toEqual([schoolA]);
      expect([...(await samples.listOver(new Date(endA.getTime() + hour)))].sort()).toEqual([
        schoolA,
        schoolB,
      ]);
    });
  });
}
