import { describe, expect, it } from 'vitest';
import type { AssignmentId, ClassId, SchoolId, SupportPlanId } from '@thp/domain';
import type { SupportPlanRepository } from '@thp/ports';
import { aSupportPlan } from '../fixtures.ts';
import { batchFindableContract, scopedRepositoryContract } from './scoped-repository.contract.ts';

/**
 * Shared suite for approved support plans. Fixtures use class-1 and teacher-1, so Postgres
 * tests seed those parents.
 */
export function supportPlanRepositoryContract(
  name: string,
  make: () => SupportPlanRepository,
): void {
  const plans = {
    make,
    sample: (schoolId: SchoolId, id: string) => aSupportPlan({ schoolId, id: id as SupportPlanId }),
  };
  scopedRepositoryContract(`${name} support plans`, {
    ...plans,
    change: (plan) => ({
      ...plan,
      goal: 'Order three fractions',
      materials: [],
      supports: [{ support: 'visuals' as const, students: [] }],
      followUpAssignmentId: 'assignment-1' as AssignmentId,
      outcome: 'partly' as const,
      outcomeNote: 'Two of three moved up.',
      outcomeAt: new Date('2026-12-30T15:00:00Z'),
    }),
    lists: [
      {
        name: 'listByClass',
        call: (repo, schoolId, plan) => repo.listByClass(schoolId, plan.classId),
      },
    ],
  });
  batchFindableContract(`${name} support plans`, plans);

  describe(`${name} (SupportPlanRepository)`, () => {
    it('lists a class’s plans newest first, with every part kept', async () => {
      const repo = make();
      const older = aSupportPlan({
        schoolId: 'school-a' as SchoolId,
        id: 'plan-older' as SupportPlanId,
        approvedAt: new Date('2026-12-01T10:00:00Z'),
      });
      const newer = aSupportPlan(
        {
          schoolId: 'school-a' as SchoolId,
          id: 'plan-newer' as SupportPlanId,
          level: 'demonstrated',
          approvedAt: new Date('2026-12-10T10:00:00Z'),
        },
        { materials: ['game'], activities: [{ text: 'Design a fraction puzzle', minutes: 20 }] },
      );
      // Plans approved before 2.5 have no recorded "before", and before part 5 no supports.
      const unrecorded = { ...older, baseline: null, supports: [] };
      await repo.save(unrecorded);
      await repo.save(newer);

      expect(await repo.listByClass('school-a' as SchoolId, older.classId)).toEqual([
        newer,
        unrecorded,
      ]);
      expect(await repo.listByClass('school-a' as SchoolId, 'class-9' as ClassId)).toEqual([]);
    });
  });
}
