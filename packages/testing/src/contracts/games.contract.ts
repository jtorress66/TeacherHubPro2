import { describe, expect, it } from 'vitest';
import type { GameHomeworkId, GameId, GamePlayId, SchoolId } from '@thp/domain';
import type { GameHomeworkRepository, GamePlayRepository, SeedSource } from '@thp/ports';
import { aGameHomework, aGamePlay } from '../fixtures.ts';
import { scopedRepositoryContract } from './scoped-repository.contract.ts';

const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;

export function seedSourceContract(name: string, make: () => SeedSource): void {
  describe(`${name} (SeedSource contract)`, () => {
    it('gives whole numbers in [0, 2^31) that change between calls', () => {
      const source = make();
      const seeds = Array.from({ length: 50 }, () => source.next());
      for (const seed of seeds) {
        expect(Number.isInteger(seed)).toBe(true);
        expect(seed).toBeGreaterThanOrEqual(0);
        expect(seed).toBeLessThan(2 ** 31);
      }
      expect(new Set(seeds).size).toBeGreaterThan(45);
    });
  });
}

/**
 * Shared suite for game plays. Fixtures use game-1, class-1 and student-1 in school-a, so
 * Postgres tests seed those parents.
 */
export function gamePlayRepositoryContract(name: string, make: () => GamePlayRepository): void {
  scopedRepositoryContract(`${name} game plays`, {
    make,
    sample: (schoolId, id) => aGamePlay({ schoolId, id: id as GamePlayId }),
    change: (play) => ({ ...play, score: 1 }),
    lists: [
      {
        name: 'listByGame',
        call: (repo, schoolId, play) => repo.listByGame(schoolId, play.gameId),
      },
    ],
  });

  describe(`${name} (GamePlayRepository)`, () => {
    it('lists a game’s plays oldest first, only for that game', async () => {
      const repo = make();
      const later = aGamePlay({
        schoolId: schoolA,
        id: 'p2' as GamePlayId,
        playedAt: new Date('2026-11-01T11:00:00Z'),
      });
      const earlier = aGamePlay({
        schoolId: schoolA,
        id: 'p1' as GamePlayId,
        playedAt: new Date('2026-11-01T10:00:00Z'),
      });
      await repo.save(later);
      await repo.save(earlier);

      expect(await repo.listByGame(schoolA, later.gameId)).toEqual([earlier, later]);
      expect(await repo.listByGame(schoolA, 'game-9' as GameId)).toEqual([]);
    });

    it('deletes a game’s plays, within the school only', async () => {
      const repo = make();
      const play = aGamePlay({ schoolId: schoolA });
      await repo.save(play);

      await repo.deleteByGame(schoolB, play.gameId);
      expect(await repo.listByGame(schoolA, play.gameId)).toHaveLength(1);
      await repo.deleteByGame(schoolA, play.gameId);
      expect(await repo.listByGame(schoolA, play.gameId)).toEqual([]);
    });
  });
}

/**
 * Shared suite for games set as homework. Fixtures use game-1, class-1 and teacher-1 in
 * school-a, so Postgres tests seed those parents.
 */
export function gameHomeworkRepositoryContract(
  name: string,
  make: () => GameHomeworkRepository,
): void {
  scopedRepositoryContract(`${name} game homework`, {
    make,
    sample: (schoolId, id) => aGameHomework({ schoolId, id: id as GameHomeworkId }),
    change: (homework) => ({ ...homework, closedAt: new Date('2026-12-16T00:00:00Z') }),
    lists: [
      {
        name: 'listByGame',
        call: (repo, schoolId, homework) => repo.listByGame(schoolId, homework.gameId),
      },
      {
        name: 'listByClass',
        call: (repo, schoolId, homework) => repo.listByClass(schoolId, homework.classId),
      },
    ],
  });

  describe(`${name} (GameHomeworkRepository)`, () => {
    const older = aGameHomework({
      schoolId: schoolA,
      id: 'hw-older' as GameHomeworkId,
      assignedAt: new Date('2026-12-01T10:00:00Z'),
      dueAt: new Date('2026-12-20T10:00:00Z'),
    });
    const newer = aGameHomework({
      schoolId: schoolA,
      id: 'hw-newer' as GameHomeworkId,
      assignedAt: new Date('2026-12-10T10:00:00Z'),
      dueAt: new Date('2026-12-12T10:00:00Z'),
    });

    it('lists a game’s homework newest first, and a class’s soonest due first', async () => {
      const repo = make();
      await repo.save(older);
      await repo.save(newer);
      expect(await repo.listByGame(schoolA, older.gameId)).toEqual([newer, older]);
      expect(await repo.listByClass(schoolA, older.classId)).toEqual([newer, older]);
      expect(await repo.listByGame(schoolA, 'game-9' as GameId)).toEqual([]);
    });

    it('deletes one homework, or a game’s homework, within the school only', async () => {
      const repo = make();
      await repo.save(older);
      await repo.save(newer);
      await repo.delete(schoolB, older.id);
      await repo.deleteByGame(schoolB, older.gameId);
      expect(await repo.listByGame(schoolA, older.gameId)).toHaveLength(2);
      await repo.delete(schoolA, older.id);
      expect(await repo.listByGame(schoolA, older.gameId)).toEqual([newer]);
      await repo.deleteByGame(schoolA, older.gameId);
      expect(await repo.listByGame(schoolA, older.gameId)).toEqual([]);
    });
  });
}
