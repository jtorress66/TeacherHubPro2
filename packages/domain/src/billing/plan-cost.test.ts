import { describe, expect, it } from 'vitest';
import { maxTeachersForCost, planCostFor } from '../index.ts';

describe('what a year costs for a number of teachers', () => {
  it('is the yearly Individual plan for one teacher, beside twelve monthly payments', () => {
    expect(planCostFor(1)).toEqual({
      planId: 'individual_yearly',
      yearCents: 7900,
      paidMonthlyCents: 11_988,
    });
  });

  it('is an Individual plan each while there are too few teachers for a school', () => {
    expect(planCostFor(9)).toEqual({
      planId: 'individual_yearly',
      yearCents: 71_100,
      paidMonthlyCents: 107_892,
    });
  });

  it('is the School plan from 10 teachers and the District plan from 100', () => {
    expect(planCostFor(10)).toEqual({
      planId: 'school',
      yearCents: 72_000,
      paidMonthlyCents: null,
    });
    expect(planCostFor(99)).toMatchObject({ planId: 'school', yearCents: 712_800 });
    expect(planCostFor(100)).toEqual({
      planId: 'district',
      yearCents: 480_000,
      paidMonthlyCents: null,
    });
  });

  it('is unknown without a whole number of teachers', () => {
    for (const teachers of [0, -3, 2.5, Number.NaN, maxTeachersForCost + 1]) {
      expect(planCostFor(teachers)).toBeNull();
    }
  });
});
