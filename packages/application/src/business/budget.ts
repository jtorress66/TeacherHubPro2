import { budgetLeftMicros, monthOf } from '@thp/domain';
import type { AiSpendLedger, Clock } from '@thp/ports';

/** What a use case needs to know whether the business assistant may still spend this month. */
export interface BudgetDeps {
  readonly aiSpend: AiSpendLedger;
  readonly clock: Clock;
  /** The business assistant's monthly AI budget, in US cents. */
  readonly capCents: number;
}

/** What is left of this month's budget, in millionths of a dollar. */
export const budgetLeft = async (deps: BudgetDeps): Promise<number> =>
  budgetLeftMicros(await deps.aiSpend.spentInMonth(monthOf(deps.clock.now())), deps.capCents);

/** Records what one task's AI calls cost against the month, when they cost anything. */
export async function recordSpend(
  deps: BudgetDeps,
  feature: string,
  costMicros: number,
): Promise<void> {
  if (costMicros <= 0) return;
  const at = deps.clock.now();
  await deps.aiSpend.record({ month: monthOf(at), feature, costMicros, at });
}
