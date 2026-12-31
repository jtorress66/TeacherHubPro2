import { chargePerBillingPeriodCents, planCatalog, type PlanId } from '../billing/plan-catalog.ts';

/** What a school leader enters: their own numbers, never ours. */
export interface SchoolImpactInput {
  readonly teachers: number;
  readonly hoursPerWeek: number;
  readonly weeks: number;
  /** What an hour of a teacher's time is worth, in US dollars. */
  readonly hourValue: number;
}

export interface SchoolImpact {
  readonly planId: PlanId;
  /** The plan's price for a year. */
  readonly costCents: number;
  readonly hours: number;
  readonly valueCents: number;
  /** The value of the time for each dollar of the plan. */
  readonly ratio: number;
}

/** The example the calculator opens with. */
export const schoolImpactExample: SchoolImpactInput = {
  teachers: 25,
  hoursPerWeek: 3,
  weeks: 36,
  hourValue: 30,
};

/** The most each number may be; more is a typing mistake. */
export const schoolImpactLimits = {
  teachers: 20_000,
  hoursPerWeek: 40,
  weeks: 52,
  hourValue: 500,
} as const satisfies Record<keyof SchoolImpactInput, number>;

const within = (value: number, max: number) => value >= 0 && value <= max;

/**
 * An estimate of the time a school might get back in a year and its value, beside the real plan
 * price. Null when a number is missing or out of range, or there are too few teachers for a plan.
 */
export function schoolImpact(input: SchoolImpactInput): SchoolImpact | null {
  const { teachers, hoursPerWeek, weeks, hourValue } = input;
  if (!Number.isInteger(teachers) || teachers < planCatalog.school.minimumSeats) return null;
  const limits = schoolImpactLimits;
  if (
    !within(teachers, limits.teachers) ||
    !within(hoursPerWeek, limits.hoursPerWeek) ||
    !within(weeks, limits.weeks) ||
    !within(hourValue, limits.hourValue)
  ) {
    return null;
  }
  const planId = teachers >= planCatalog.district.minimumSeats ? 'district' : 'school';
  const costCents = chargePerBillingPeriodCents(planId, teachers);
  const hours = teachers * hoursPerWeek * weeks;
  const valueCents = Math.round(hours * hourValue * 100);
  return { planId, costCents, hours, valueCents, ratio: valueCents / costCents };
}
