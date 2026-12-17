import { describe, expect, it } from 'vitest';
import { classSkillSummary } from './class-skill-summary.ts';

const skill = (reteach: number) => ({
  counts: { reteach, practice: 1, demonstrated: 2, not_enough: 0 },
});

describe('the Skills page headline', () => {
  it('counts the standards, those with anyone to reteach, the plans and the reviews due', () => {
    expect(
      classSkillSummary(
        [skill(2), skill(0), skill(1)],
        [{ reviewDue: true }, { reviewDue: false }],
      ),
    ).toEqual({ standards: 3, needReteach: 2, plans: 2, reviewsDue: 1 });
  });

  it('is all zero for a class with nothing yet', () => {
    expect(classSkillSummary([], [])).toEqual({
      standards: 0,
      needReteach: 0,
      plans: 0,
      reviewsDue: 0,
    });
  });
});
