import {
  activateSubscription,
  cancelSubscription,
  err,
  markPastDue,
  ok,
  renewSubscription,
  type Result,
  type Subscription,
  type SubscriptionError,
  type ValidationError,
} from '@thp/domain';
import type { BillingEvent, BillingEvents, SubscriptionRepository } from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import { RewardReferrer, type RewardReferrerDeps } from '../referrals/referrals.ts';

export interface HandleBillingWebhookDeps extends RewardReferrerDeps {
  readonly billingEvents: BillingEvents;
  readonly subscriptions: SubscriptionRepository;
}

type EventOf<T extends BillingEvent['type']> = Extract<BillingEvent, { type: T }>;
type Outcome = Result<Subscription, SubscriptionError | ValidationError>;
type Apply<T extends BillingEvent['type']> = (sub: Subscription, event: EventOf<T>) => Outcome;

/** How each event changes a subscription. A replay finds it already changed and leaves it. */
const appliers: { readonly [T in BillingEvent['type']]: Apply<T> } = {
  // The same payment again changes nothing: a replay leaves an active plan, and a late copy of a
  // canceled plan's old payment never reopens it. Only a new payment does.
  checkout_completed: (sub, event) =>
    sub.externalId === event.externalId
      ? sub.status === 'active'
        ? ok(sub)
        : err({ code: 'invalid_transition', from: sub.status, action: 'activate' })
      : activateSubscription(sub, {
          currentPeriodEnd: event.currentPeriodEnd,
          externalId: event.externalId,
          planId: event.planId,
          quantity: event.quantity,
        }),
  renewed: (sub, event) => renewSubscription(sub, event.currentPeriodEnd),
  payment_failed: (sub) => (sub.status === 'past_due' ? ok(sub) : markPastDue(sub)),
  canceled: (sub) => (sub.status === 'canceled' ? ok(sub) : cancelSubscription(sub)),
};

function applyEvent<T extends BillingEvent['type']>(sub: Subscription, event: EventOf<T>): Outcome {
  return (appliers[event.type] as Apply<T>)(sub, event);
}

/**
 * Applies a verified billing webhook. An error makes the provider retry (for example when an
 * event arrives before the subscription it refers to); events that no longer fit are ignored.
 */
export class HandleBillingWebhook {
  private readonly rewards: RewardReferrer;

  constructor(private readonly deps: HandleBillingWebhookDeps) {
    this.rewards = new RewardReferrer(deps);
  }

  async execute(input: {
    payload: string;
    signature: string;
  }): Promise<Result<{ handled: boolean }, UseCaseError>> {
    const parsed = this.deps.billingEvents.parseWebhook(input.payload, input.signature);
    if (!parsed.ok) {
      return parsed.error.code === 'invalid_signature'
        ? fail('invalid_signature')
        : ok({ handled: false });
    }
    const event = parsed.value;
    const subscription = await this.find(event);
    if (!subscription) return fail('unknown_subscription');

    const outcome = applyEvent(subscription, event);
    if (!outcome.ok) {
      return 'field' in outcome.error ? fail('below_minimum_seats') : ok({ handled: false });
    }
    if (outcome.value !== subscription) await this.deps.subscriptions.save(outcome.value);
    // A colleague invited by another teacher has paid: the inviter's free month, given once.
    if ('paid' in event && event.paid) {
      const rewarded = await this.rewards.afterPayment(subscription.schoolId);
      if (!rewarded.ok) return rewarded;
    }
    return ok({ handled: true });
  }

  private find(event: BillingEvent): Promise<Subscription | null> {
    return event.type === 'checkout_completed'
      ? this.deps.subscriptions.findById(event.schoolId, event.clientReference)
      : this.deps.subscriptions.findByExternalId(event.externalId);
  }
}
