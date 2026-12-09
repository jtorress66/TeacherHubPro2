import {
  isValidQuantity,
  mayManageBilling,
  ok,
  type PlanId,
  type Result,
  type User,
} from '@thp/domain';
import type {
  CheckoutSessions,
  Clock,
  SampleSchoolReader,
  SubscriptionRepository,
} from '@thp/ports';
import { findSchoolSubscription } from '../accounts/school-subscription.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { refuseInSampleSchool } from '../accounts/sample-school.ts';

export interface StartCheckoutDeps {
  readonly checkout: CheckoutSessions;
  readonly subscriptions: SubscriptionRepository;
  readonly clock: Clock;
  readonly appUrl: string;
  readonly sampleSchools: SampleSchoolReader;
}

export interface CheckoutInput {
  readonly actor: User;
  readonly planId: PlanId;
  readonly quantity: number;
  /** The interface language, so the teacher returns to the same language. */
  readonly locale: string;
}

/**
 * Opens a hosted checkout for the school's subscription. During the free trial the first charge is
 * set for the trial's end, so subscribing early never costs free days. A school whose trial ended
 * or whose plan was canceled may buy again, charged at once; one paying already may not.
 */
export class StartCheckout {
  constructor(private readonly deps: StartCheckoutDeps) {}

  async execute(input: CheckoutInput): Promise<Result<{ url: string }, UseCaseError>> {
    const { actor } = input;
    const open = await refuseInSampleSchool(this.deps.sampleSchools, actor.schoolId);
    if (!open.ok) return open;
    const subscription = await findSchoolSubscription(this.deps.subscriptions, actor.schoolId);
    if (!subscription) return fail('not_found');
    if (!mayManageBilling(actor, subscription)) return fail('forbidden');
    if (subscription.status === 'active' || subscription.status === 'past_due') {
      return fail('already_subscribed');
    }
    if (!isValidQuantity(input.planId, input.quantity)) return fail('below_minimum_seats');

    const now = this.deps.clock.now();
    const billingPage = `${this.deps.appUrl}/${input.locale}/app/billing`;
    const session = await this.deps.checkout.createCheckout({
      planId: input.planId,
      quantity: input.quantity,
      customerEmail: actor.email,
      clientReference: subscription.id,
      schoolId: subscription.schoolId,
      trialEnd:
        subscription.status === 'trialing' && now < subscription.trialEndsAt
          ? subscription.trialEndsAt
          : null,
      successUrl: `${billingPage}?checkout=success`,
      cancelUrl: `${billingPage}?checkout=canceled`,
    });
    return session.ok ? ok({ url: session.value.url }) : fail('billing_failed');
  }
}
