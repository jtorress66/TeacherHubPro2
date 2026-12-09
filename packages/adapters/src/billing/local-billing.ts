import { createHmac, randomUUID, timingSafeEqual } from 'node:crypto';
import {
  err,
  ok,
  planCatalog,
  type PlanId,
  type Result,
  type SchoolId,
  type SubscriptionId,
} from '@thp/domain';
import type {
  BillingError,
  BillingPortal,
  BillingEvent,
  BillingEventError,
  BillingEvents,
  BillingRewards,
  SubscriptionRenewal,
  CheckoutRequest,
  CheckoutSession,
  CheckoutSessions,
} from '@thp/ports';

/**
 * Development and E2E stand-in for a payment provider. The checkout is a page inside the app
 * whose "Pay" button sends an HMAC-signed webhook through the same endpoint and verification
 * path as Stripe. The web config refuses it in production.
 */
export class LocalCheckoutSessions implements CheckoutSessions {
  constructor(private readonly appUrl: string) {}

  createCheckout(request: CheckoutRequest): Promise<Result<CheckoutSession, BillingError>> {
    const url = new URL('/billing/local-checkout', this.appUrl);
    url.search = new URLSearchParams({
      plan: request.planId,
      quantity: String(request.quantity),
      subscription: request.clientReference,
      school: request.schoolId,
      email: request.customerEmail,
      success: request.successUrl,
      cancel: request.cancelUrl,
    }).toString();
    return Promise.resolve(
      ok({ sessionId: `local_${request.clientReference}`, url: url.toString() }),
    );
  }
}

type LocalEvent = BillingEvent | { readonly type: 'local.ignored' };

const hmac = (secret: string, payload: string): string =>
  `sha256=${createHmac('sha256', secret).update(payload).digest('hex')}`;

export function signLocalWebhook(
  secret: string,
  event: LocalEvent,
): { readonly payload: string; readonly signature: string } {
  const payload = JSON.stringify(event);
  return { payload, signature: hmac(secret, payload) };
}

const reviveDates = (_key: string, value: unknown): unknown =>
  typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value) ? new Date(value) : value;

const handled: ReadonlySet<string> = new Set<BillingEvent['type']>([
  'checkout_completed',
  'renewed',
  'payment_failed',
  'canceled',
]);

export class LocalBillingEvents implements BillingEvents {
  constructor(private readonly secret: string) {}

  parseWebhook(payload: string, signature: string): Result<BillingEvent, BillingEventError> {
    const expected = Buffer.from(hmac(this.secret, payload));
    const given = Buffer.from(signature);
    if (given.length !== expected.length || !timingSafeEqual(given, expected)) {
      return err({ code: 'invalid_signature' });
    }
    const event = JSON.parse(payload, reviveDates) as LocalEvent;
    return handled.has(event.type) ? ok(event as BillingEvent) : err({ code: 'unsupported_event' });
  }
}

type Fetch = (url: string, init: RequestInit) => Promise<Response>;

export interface LocalPurchase {
  readonly subscriptionId: SubscriptionId;
  readonly schoolId: SchoolId;
  readonly planId: PlanId;
  readonly quantity: number;
}

/** Plays the payment provider for the local checkout page: after "payment" it sends the webhook. */
export class LocalCheckoutSimulator {
  static readonly signatureHeader = 'x-teacherhub-signature';

  constructor(
    private readonly appUrl: string,
    private readonly secret: string,
    private readonly fetchFn: Fetch = fetch,
    private readonly now: () => Date = () => new Date(),
  ) {}

  async pay(purchase: LocalPurchase): Promise<Result<null, 'webhook_rejected'>> {
    const periodEnd = new Date(this.now());
    const months = planCatalog[purchase.planId].billedEvery === 'year' ? 12 : 1;
    periodEnd.setUTCMonth(periodEnd.getUTCMonth() + months);
    const { payload, signature } = signLocalWebhook(this.secret, {
      type: 'checkout_completed',
      clientReference: purchase.subscriptionId,
      schoolId: purchase.schoolId,
      externalId: `local_sub_${randomUUID()}`,
      planId: purchase.planId,
      quantity: purchase.quantity,
      currentPeriodEnd: periodEnd,
      // The test checkout takes the money at once: there is no trial to wait for.
      paid: true,
    });
    const response = await this.fetchFn(new URL('/api/billing/webhook', this.appUrl).toString(), {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        [LocalCheckoutSimulator.signatureHeader]: signature,
      },
      body: payload,
    });
    return response.ok ? ok(null) : err('webhook_rejected');
  }
}

/** The stand-in has no real charges to move; the free month is recorded on our side only. */
export class LocalBillingRewards implements BillingRewards {
  delayNextCharge(): Promise<Result<null, BillingError>> {
    return Promise.resolve(ok(null));
  }
}

/** The stand-in has no renewals to stop; the local plan simply runs until it is canceled. */
/** Without Stripe there is no billing page: the link leads straight back to Billing. */
export class LocalBillingPortal implements BillingPortal {
  openPortal(
    _externalId: string,
    returnUrl: string,
  ): Promise<Result<{ url: string }, BillingError>> {
    const url = new URL(returnUrl);
    url.searchParams.set('portal', 'local');
    return Promise.resolve(ok({ url: url.toString() }));
  }
}

export class LocalSubscriptionRenewal implements SubscriptionRenewal {
  stopRenewal(): Promise<Result<null, BillingError>> {
    return Promise.resolve(ok(null));
  }

  resumeRenewal(): Promise<Result<null, BillingError>> {
    return Promise.resolve(ok(null));
  }
}
