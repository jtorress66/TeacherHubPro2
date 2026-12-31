import { chargePerBillingPeriodCents, planCatalog, type PlanId } from './plan-catalog.ts';

/** More teachers than this is a typing mistake. */
export const maxTeachersForCost = 20_000;

export interface PlanCost {
  readonly planId: PlanId;
  /** What everyone's plan costs for one year. */
  readonly yearCents: number;
  /** The same year paid month by month; null for plans billed only once a year. */
  readonly paidMonthlyCents: number | null;
}

/**
 * The plan that fits a number of teachers and what a year of it costs: District or School from
 * their minimum, otherwise an Individual plan for each teacher. Null when it is not a whole number.
 */
export function planCostFor(teachers: number): PlanCost | null {
  if (!Number.isInteger(teachers) || teachers < 1 || teachers > maxTeachersForCost) return null;
  for (const planId of ['district', 'school'] as const) {
    if (teachers >= planCatalog[planId].minimumSeats) {
      return {
        planId,
        yearCents: chargePerBillingPeriodCents(planId, teachers),
        paidMonthlyCents: null,
      };
    }
  }
  return {
    planId: 'individual_yearly',
    yearCents: planCatalog.individual_yearly.priceCents * teachers,
    paidMonthlyCents: planCatalog.individual_monthly.priceCents * 12 * teachers,
  };
}
