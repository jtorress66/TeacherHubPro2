import { describe, expect, it } from 'vitest';
import type { SchoolId, SchoolStandards, UserId } from '@thp/domain';
import type { SchoolStandardsRepository } from '@thp/ports';

/** Uses the shared fixtures: school-a and school-b. */
const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;

const list = (over: Partial<SchoolStandards> = {}): SchoolStandards => ({
  schoolId: schoolA,
  name: 'Religión, Colegio Riverside',
  standards: [
    {
      code: 'REL.3.1',
      description: 'Reconoce los sacramentos: “bautismo” y otros',
      subject: 'religion',
      grades: ['3', '4'],
      category: 'reading',
    },
    { code: 'REL.K.1', description: 'Ora', subject: 'religion', grades: ['K'], category: null },
  ],
  confirmedBy: 'teacher-1' as UserId,
  confirmedAt: new Date('2026-12-26T12:00:00Z'),
  ...over,
});

export function schoolStandardsRepositoryContract(
  name: string,
  make: () => SchoolStandardsRepository,
): void {
  describe(`${name} (SchoolStandardsRepository contract)`, () => {
    it('keeps a school’s list as it was, for that school only', async () => {
      const lists = make();
      await lists.save(list());
      expect(await lists.find(schoolA)).toEqual(list());
      expect(await lists.find(schoolB)).toBeNull();
    });

    it('replaces the list whole', async () => {
      const lists = make();
      await lists.save(list());
      const next = list({
        name: 'New list',
        standards: list().standards.slice(1),
        confirmedAt: new Date('2027-01-02T12:00:00Z'),
      });
      await lists.save(next);
      expect(await lists.find(schoolA)).toEqual(next);
    });

    it('removes one school’s list and leaves the others', async () => {
      const lists = make();
      await lists.save(list());
      await lists.save(list({ schoolId: schoolB }));
      await lists.remove(schoolA);
      expect(await lists.find(schoolA)).toBeNull();
      expect(await lists.find(schoolB)).toEqual(list({ schoolId: schoolB }));
    });
  });
}
