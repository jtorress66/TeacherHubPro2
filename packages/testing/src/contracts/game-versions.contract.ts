import { describe, expect, it } from 'vitest';
import type { GameId, GameVersionId, SchoolId, StudentId } from '@thp/domain';
import type { GameVersionRepository } from '@thp/ports';
import { aGameVersion } from '../fixtures.ts';
import { deletableContract, scopedRepositoryContract } from './scoped-repository.contract.ts';

/**
 * Shared suite for approved game versions. Fixtures use game-1 and teacher-1, so Postgres tests
 * seed those parents.
 */
export function gameVersionRepositoryContract(
  name: string,
  make: () => GameVersionRepository,
): void {
  const versions = {
    make,
    sample: (schoolId: SchoolId, id: string) => aGameVersion({ schoolId, id: id as GameVersionId }),
  };
  scopedRepositoryContract(`${name} game versions`, {
    ...versions,
    change: (version) => ({
      ...version,
      areas: ['math'] as const,
      studentIds: ['student-2' as StudentId],
      text: { items: [] },
      sourceKey: 'def456',
    }),
    lists: [
      {
        name: 'listByGame',
        call: (repo, schoolId, version) => repo.listByGame(schoolId, version.gameId),
      },
    ],
  });
  deletableContract(`${name} game versions`, versions);

  describe(`${name} (GameVersionRepository)`, () => {
    it('lists a game’s versions oldest first, with every part kept', async () => {
      const repo = make();
      const school = 'school-a' as SchoolId;
      const newer = aGameVersion({
        schoolId: school,
        id: 'game-version-newer' as GameVersionId,
        approvedAt: new Date('2026-12-22T10:00:00Z'),
        studentIds: [],
      });
      const older = aGameVersion({
        schoolId: school,
        id: 'game-version-older' as GameVersionId,
        approvedAt: new Date('2026-12-20T10:00:00Z'),
      });
      await repo.save(newer);
      await repo.save(older);

      expect(await repo.listByGame(school, older.gameId)).toEqual([older, newer]);
      expect(await repo.listByGame(school, 'game-9' as GameId)).toEqual([]);
    });
  });
}
