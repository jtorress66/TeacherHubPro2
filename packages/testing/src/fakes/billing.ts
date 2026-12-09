import { err, ok, type PlanId, type Result, type SchoolId, type SubscriptionId } from '@thp/domain';
import type {
  BillingError,
  BillingPortal,
  BillingRewards,
  BillingEvent,
  BillingEventError,
  BillingEvents,
  CheckoutRequest,
  CheckoutSession,
  CheckoutSessions,
  SubscriptionRenewal,
} from '@thp/ports';

/** A stand-in billing page: remembers what was opened. */
export class FakeBillingPortal implements BillingPortal {
  readonly opened: { readonly externalId: string; readonly returnUrl: string }[] = [];

  constructor(private readonly options: { readonly fail?: boolean } = {}) {}

  openPortal(
    externalId: string,
    returnUrl: string,
  ): Promise<Result<{ url: string }, BillingError>> {
    if (this.options.fail === true) return Promise.resolve(err({ code: 'unavailable' }));
    this.opened.push({ externalId, returnUrl });
    return Promise.resolve(ok({ url: `https://billing.test/portal/${externalId}` }));
  }
}

export class FakeCheckoutSessions implements CheckoutSessions {
  readonly requests: CheckoutRequest[] = [];

  constructor(private readonly options: { readonly fail?: boolean } = {}) {}

  createCheckout(request: CheckoutRequest): Promise<Result<CheckoutSession, BillingError>> {
    if (this.options.fail === true) return Promise.resolve(err({ code: 'unavailable' }));
    this.requests.push(request);
    const sessionId = `cs_test_${String(this.requests.length)}`;
    return Promise.resolve(ok({ sessionId, url: `https://checkout.test/${sessionId}` }));
  }
}

type Payload = Record<string, unknown>;

const isPayload = (value: unknown): value is Payload => typeof value === 'object' && value !== null;
const text = (payload: Payload, key: string): string => String(payload[key]);
const date = (payload: Payload, key: string): Date => new Date(text(payload, key));

const readers: Readonly<Record<BillingEvent['type'], (payload: Payload) => BillingEvent>> = {
  checkout_completed: (p) => ({
    type: 'checkout_completed',
    clientReference: text(p, 'clientReference') as SubscriptionId,
    schoolId: text(p, 'schoolId') as SchoolId,
    externalId: text(p, 'externalId'),
    planId: text(p, 'planId') as PlanId,
    quantity: Number(p.quantity),
    currentPeriodEnd: date(p, 'currentPeriodEnd'),
    paid: p.paid === true,
  }),
  renewed: (p) => ({
    type: 'renewed',
    externalId: text(p, 'externalId'),
    currentPeriodEnd: date(p, 'currentPeriodEnd'),
    paid: p.paid === true,
  }),
  payment_failed: (p) => ({ type: 'payment_failed', externalId: text(p, 'externalId') }),
  canceled: (p) => ({ type: 'canceled', externalId: text(p, 'externalId') }),
};

const isEventType = (value: unknown): value is BillingEvent['type'] =>
  typeof value === 'string' && value in readers;

function parseJson(payload: string): unknown {
  try {
    return JSON.parse(payload);
  } catch {
    return null;
  }
}

/** Webhooks signed with a fixed test signature, carrying our events as JSON. */
export class FakeBillingEvents implements BillingEvents {
  static readonly signature = 'test-signature';

  static sign(event: BillingEvent): { readonly payload: string; readonly signature: string } {
    return { payload: JSON.stringify(event), signature: FakeBillingEvents.signature };
  }

  parseWebhook(payload: string, signature: string): Result<BillingEvent, BillingEventError> {
    if (signature !== FakeBillingEvents.signature) return err({ code: 'invalid_signature' });
    const parsed = parseJson(payload);
    if (!isPayload(parsed) || !isEventType(parsed.type)) return err({ code: 'unsupported_event' });
    return ok(readers[parsed.type](parsed));
  }
}

/** Records each delayed charge; `fail` plays the provider being down. */
export class FakeBillingRewards implements BillingRewards {
  readonly delays: { readonly externalId: string; readonly until: Date }[] = [];
  fail = false;

  delayNextCharge(externalId: string, until: Date): Promise<Result<null, BillingError>> {
    if (this.fail) return Promise.resolve(err({ code: 'unavailable' }));
    this.delays.push({ externalId, until });
    return Promise.resolve(ok(null));
  }
}

/** Records which subscriptions stopped or resumed renewing; `fail` plays the provider being down. */
export class FakeSubscriptionRenewal implements SubscriptionRenewal {
  readonly stopped: string[] = [];
  readonly resumed: string[] = [];
  fail = false;

  stopRenewal(externalId: string): Promise<Result<null, BillingError>> {
    if (this.fail) return Promise.resolve(err({ code: 'unavailable' }));
    this.stopped.push(externalId);
    return Promise.resolve(ok(null));
  }

  resumeRenewal(externalId: string): Promise<Result<null, BillingError>> {
    if (this.fail) return Promise.resolve(err({ code: 'unavailable' }));
    this.resumed.push(externalId);
    return Promise.resolve(ok(null));
  }
}
