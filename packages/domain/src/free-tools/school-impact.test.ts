import { describe, expect, it } from 'vitest';
import { schoolImpact, schoolImpactExample } from './school-impact.ts';

describe('schoolImpact', () => {
  it('works out the example a school leader starts from', () => {
    expect(schoolImpact(schoolImpactExample)).toEqual({
      planId: 'school',
      costCents: 180_000,
      hours: 2700,
      valueCents: 8_100_000,
      ratio: 45,
    });
  });

  it('uses the District price from its first 100 teachers', () => {
    const at = (teachers: number) => schoolImpact({ ...schoolImpactExample, teachers });
    expect(at(99)).toMatchObject({ planId: 'school', costCents: 99 * 7200 });
    expect(at(100)).toMatchObject({ planId: 'district', costCents: 100 * 4800 });
  });

  it('gives no estimate below the smallest school plan, or without real numbers', () => {
    expect(schoolImpact({ ...schoolImpactExample, teachers: 9 })).toBeNull();
    expect(schoolImpact({ ...schoolImpactExample, teachers: 12.5 })).toBeNull();
    expect(schoolImpact({ ...schoolImpactExample, hoursPerWeek: Number.NaN })).toBeNull();
    expect(schoolImpact({ ...schoolImpactExample, hoursPerWeek: 41 })).toBeNull();
    expect(schoolImpact({ ...schoolImpactExample, weeks: 53 })).toBeNull();
    expect(schoolImpact({ ...schoolImpactExample, hourValue: -1 })).toBeNull();
  });

  it('counts no hours as no value, never as an error', () => {
    expect(schoolImpact({ ...schoolImpactExample, hoursPerWeek: 0 })).toMatchObject({
      hours: 0,
      valueCents: 0,
      ratio: 0,
    });
  });
});
