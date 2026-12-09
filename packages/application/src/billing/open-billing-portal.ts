import { mayManageBilling, ok, type Result, type User } from '@thp/domain';
import type { BillingPortal, SubscriptionRepository } from '@thp/ports';
import { findSchoolSubscription } from '../accounts/school-subscription.ts';
import { fail, type UseCaseError } from '../errors.ts';

export interface OpenBillingPortalDeps {
  readonly billingPortal: BillingPortal;
  readonly subscriptions: SubscriptionRepository;
  readonly appUrl: string;
}

/**
 * Opens the payment provider's billing page (card, receipts, cancelling) for a school that has
 * paid, for whoever pays or runs the school; it returns them to the Billing page.
 */
export class OpenBillingPortal {
  constructor(private readonly deps: OpenBillingPortalDeps) {}

  async execute(input: {
    readonly actor: User;
    readonly locale: string;
  }): Promise<Result<{ url: string }, UseCaseError>> {
    const subscription = await findSchoolSubscription(
      this.deps.subscriptions,
      input.actor.schoolId,
    );
    if (subscription?.externalId == null) return fail('not_found');
    if (!mayManageBilling(input.actor, subscription)) return fail('forbidden');
    const opened = await this.deps.billingPortal.openPortal(
      subscription.externalId,
      `${this.deps.appUrl}/${input.locale}/app/billing`,
    );
    return opened.ok ? ok(opened.value) : fail('billing_failed');
  }
}
