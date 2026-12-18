import { describe, expect, it } from 'vitest';
import type { GrowthGoalId, MaterialReviewId, ReflectionId, SchoolId, UserId } from '@thp/domain';
import type {
  GrowthCoachUsage,
  GrowthGoalRepository,
  MaterialReviewRepository,
  ReflectionRepository,
} from '@thp/ports';
import { aGrowthGoal, aMaterialReview, aReflection } from '../fixtures.ts';

export interface GrowthStores {
  readonly goals: GrowthGoalRepository;
  readonly reflections: ReflectionRepository;
  readonly reviews: MaterialReviewRepository;
  readonly usage: GrowthCoachUsage;
}

/**
 * Shared suite for the growth coach's stores. Fixtures use teacher-1 (and teacher-2 for the
 * second owner) and plan-1, so Postgres tests seed them.
 */
export function growthRepositoryContract(name: string, make: () => GrowthStores): void {
  const school = 'school-a' as SchoolId;
  const other = 'school-b' as SchoolId;
  const me = 'teacher-1' as UserId;
  const colleague = 'teacher-2' as UserId;
  const at = (iso: string) => new Date(iso);

  describe(`${name} (growth coach stores)`, () => {
    it('keeps goals per owner, newest first, only in their own school', async () => {
      const { goals } = make();
      const first = aGrowthGoal({
        id: 'goal-1' as GrowthGoalId,
        schoolId: school,
        createdAt: at('2026-12-18T15:00:00Z'),
      });
      const second = aGrowthGoal({
        id: 'goal-2' as GrowthGoalId,
        schoolId: school,
        targetDate: null,
        createdAt: at('2026-12-19T15:00:00Z'),
      });
      await goals.save(first);
      await goals.save(second);
      await goals.save(
        aGrowthGoal({ id: 'goal-3' as GrowthGoalId, schoolId: school, ownerId: colleague }),
      );
      expect((await goals.listByOwner(school, me)).map((g) => g.id)).toEqual(['goal-2', 'goal-1']);
      expect(await goals.findById(school, first.id)).toEqual(first);
      expect(await goals.findById(other, first.id)).toBeNull();
      expect(await goals.listByOwner(other, me)).toEqual([]);
      const achieved = { ...first, status: 'achieved' as const, updatedAt: at('2026-12-20') };
      await goals.save(achieved);
      expect(await goals.findById(school, first.id)).toEqual(achieved);
      await goals.delete(other, first.id);
      expect(await goals.findById(school, first.id)).not.toBeNull();
      await goals.delete(school, first.id);
      expect(await goals.findById(school, first.id)).toBeNull();
    });

    it('keeps reflections with their coaching and Try next marks', async () => {
      const { reflections } = make();
      const coached = aReflection({ id: 'reflection-1' as ReflectionId, schoolId: school });
      const waiting = aReflection({
        id: 'reflection-2' as ReflectionId,
        schoolId: school,
        coachingStatus: 'waiting',
        coaching: null,
        ideas: [],
        createdAt: at('2026-12-19T15:00:00Z'),
      });
      await reflections.save(coached);
      await reflections.save(waiting);
      expect((await reflections.listByOwner(school, me)).map((r) => r.id)).toEqual([
        'reflection-2',
        'reflection-1',
      ]);
      const saved = { ...coached, ideas: ['saved', 'done'] as const };
      await reflections.save(saved);
      expect(await reflections.findById(school, coached.id)).toEqual(saved);
      expect(await reflections.findById(other, coached.id)).toBeNull();
      await reflections.delete(school, coached.id);
      expect(await reflections.findById(school, coached.id)).toBeNull();
    });

    it('keeps material reviews per owner, newest first', async () => {
      const { reviews } = make();
      const review = aMaterialReview({ id: 'review-1' as MaterialReviewId, schoolId: school });
      await reviews.save(review);
      await reviews.save(
        aMaterialReview({
          id: 'review-2' as MaterialReviewId,
          schoolId: school,
          createdAt: at('2026-12-19T15:00:00Z'),
        }),
      );
      expect((await reviews.listByOwner(school, me)).map((r) => r.id)).toEqual([
        'review-2',
        'review-1',
      ]);
      expect(await reviews.findById(school, review.id)).toEqual(review);
      expect(await reviews.listByOwner(school, colleague)).toEqual([]);
      await reviews.delete(school, review.id);
      expect(await reviews.findById(school, review.id)).toBeNull();
    });

    it('counts teachers, goals, reflections and reviews across schools, nothing else', async () => {
      const stores = make();
      await stores.goals.save(aGrowthGoal({ schoolId: school }));
      await stores.goals.save(
        aGrowthGoal({ id: 'goal-2' as GrowthGoalId, schoolId: school, ownerId: colleague }),
      );
      await stores.reflections.save(aReflection({ schoolId: school }));
      await stores.reviews.save(aMaterialReview({ schoolId: other }));
      // teacher-1 wrote in both schools: still one teacher.
      expect(await stores.usage.counts()).toEqual({
        teachers: 2,
        goals: 2,
        reflections: 1,
        reviews: 1,
      });
    });
  });
}
