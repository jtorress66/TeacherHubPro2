import { describe, expect, it } from 'vitest';
import type { ClassId, FamilyCardId, SchoolId } from '@thp/domain';
import type { FamilyCardRepository } from '@thp/ports';
import { aFamilyCard } from '../fixtures.ts';
import { batchFindableContract, scopedRepositoryContract } from './scoped-repository.contract.ts';

/** Shared suite for family cards. Fixtures use class-1, so Postgres tests seed it. */
export function familyCardRepositoryContract(name: string, make: () => FamilyCardRepository): void {
  const cards = {
    make,
    sample: (schoolId: SchoolId, id: string) =>
      aFamilyCard({ schoolId, id: id as FamilyCardId, standard: `CODE.${id}` }),
  };
  scopedRepositoryContract(`${name} family cards`, {
    ...cards,
    change: (card) => ({
      ...card,
      title: 'Fractions at home',
      steps: ['Fold a paper strip in halves, then quarters.'],
      minutes: 15,
      sharedAt: new Date('2026-12-18T15:00:00Z'),
      translations: {
        status: 'ready' as const,
        languages: ['es' as const],
        source: { title: card.title, meaning: card.meaning, steps: card.steps },
        items: [
          {
            language: 'es' as const,
            title: 'Fracciones',
            meaning: 'Comparar fracciones.',
            steps: ['Doble una tira de papel.'],
          },
        ],
      },
    }),
    lists: [
      {
        name: 'listByClass',
        call: (repo, schoolId, card) => repo.listByClass(schoolId, card.classId),
      },
    ],
  });
  batchFindableContract(`${name} family cards`, cards);

  describe(`${name} (FamilyCardRepository)`, () => {
    const school = 'school-a' as SchoolId;

    it('finds a class’s card for a standard, and nothing for another class or school', async () => {
      const repo = make();
      const card = aFamilyCard({ schoolId: school, id: 'card-a' as FamilyCardId });
      await repo.save(card);
      expect(await repo.findByStandard(school, card.classId, card.standard)).toEqual(card);
      expect(await repo.findByStandard(school, card.classId, 'OTHER.1')).toBeNull();
      expect(await repo.findByStandard(school, 'class-9' as ClassId, card.standard)).toBeNull();
      expect(
        await repo.findByStandard('school-b' as SchoolId, card.classId, card.standard),
      ).toBeNull();
    });

    it('lists a class’s cards most recently changed first', async () => {
      const repo = make();
      const older = aFamilyCard({
        schoolId: school,
        id: 'card-older' as FamilyCardId,
        standard: 'A.1',
        updatedAt: new Date('2026-12-01T10:00:00Z'),
      });
      const newer = aFamilyCard({
        schoolId: school,
        id: 'card-newer' as FamilyCardId,
        standard: 'B.1',
        sharedAt: new Date('2026-12-10T10:00:00Z'),
        updatedAt: new Date('2026-12-10T10:00:00Z'),
      });
      await repo.save(older);
      await repo.save(newer);
      expect(await repo.listByClass(school, older.classId)).toEqual([newer, older]);
      expect(await repo.listByClass(school, 'class-9' as ClassId)).toEqual([]);
    });
  });
}
