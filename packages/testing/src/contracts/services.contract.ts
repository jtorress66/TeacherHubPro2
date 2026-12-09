import { describe, expect, it } from 'vitest';
import type { Email, SchoolId, SubscriptionId } from '@thp/domain';
import type {
  BillingEvent,
  BillingEvents,
  BillingRewards,
  SubscriptionRenewal,
  BillingPortal,
  CheckoutSessions,
  LlmClient,
  LlmError,
  Mailer,
  TextToSpeech,
  TextToSpeechError,
} from '@thp/ports';

/**
 * Contracts for ports backed by external services. Fakes run them now; real adapters run
 * them against recorded HTTP responses (MSW) in later steps.
 */

export function llmClientContract(
  name: string,
  setup: {
    readonly replying: (text: string) => LlmClient;
    readonly failing: (code: LlmError['code']) => LlmClient;
  },
): void {
  describe(`${name} (LlmClient contract)`, () => {
    const request = {
      system: 'You are a test.',
      messages: [{ role: 'user' as const, content: 'Hi' }],
      maxTokens: 50,
    };

    it('returns the model text', async () => {
      const result = await setup.replying('Hello!').complete(request);
      expect(result.ok && result.value.text).toBe('Hello!');
    });

    it('accepts a message whose leading part repeats across requests', async () => {
      const result = await setup.replying('Hello!').complete({
        ...request,
        messages: [{ role: 'user', content: 'Shared rules. Hi', stablePrefix: 'Shared rules. ' }],
      });
      expect(result.ok && result.value.text).toBe('Hello!');
    });

    it.each(['rate_limited', 'unavailable', 'invalid_request', 'refused'] as const)(
      'maps a %s failure to a typed error',
      async (code) => {
        expect(await setup.failing(code).complete(request)).toEqual({ ok: false, error: { code } });
      },
    );
  });
}

export function textToSpeechContract(
  name: string,
  setup: {
    readonly working: () => TextToSpeech;
    readonly failing: (code: TextToSpeechError['code']) => TextToSpeech;
  },
): void {
  describe(`${name} (TextToSpeech contract)`, () => {
    const request = { text: 'Hola clase', voice: 'alloy', language: 'es' as const };

    it('returns audio with a mime type', async () => {
      const result = await setup.working().synthesize(request);
      expect(
        result.ok && result.value.audio.length > 0 && result.value.mimeType.startsWith('audio/'),
      ).toBe(true);
    });

    it('maps failures to typed errors', async () => {
      expect(await setup.failing('unavailable').synthesize(request)).toEqual({
        ok: false,
        error: { code: 'unavailable' },
      });
    });
  });
}

export function mailerContract(
  name: string,
  setup: { readonly accepting: () => Mailer; readonly rejecting: () => Mailer },
): void {
  describe(`${name} (Mailer contract)`, () => {
    const message = {
      to: 'parent@mail.com' as Email,
      subject: 'Hi',
      html: '<p>Hi</p>',
      text: 'Hi',
    };

    it('returns a message id when accepted', async () => {
      const result = await setup.accepting().send(message);
      expect(result.ok && result.value.messageId.length > 0).toBe(true);
    });

    it('reports a rejected message', async () => {
      // The provider's reason may come along for logs; the code is the contract.
      expect(await setup.rejecting().send(message)).toMatchObject({
        ok: false,
        error: { code: 'rejected' },
      });
    });
  });
}

export function checkoutSessionsContract(
  name: string,
  setup: {
    readonly working: () => CheckoutSessions;
    /** A provider that is down. Omitted for providers that cannot fail (the local test checkout). */
    readonly failing?: () => CheckoutSessions;
  },
): void {
  describe(`${name} (CheckoutSessions contract)`, () => {
    const request = {
      planId: 'school' as const,
      quantity: 12,
      customerEmail: 'admin@school.edu' as Email,
      clientReference: 'sub-1' as SubscriptionId,
      schoolId: 'school-1' as SchoolId,
      trialEnd: new Date('2026-09-08T00:00:00Z'),
      successUrl: 'https://app.test/billing/success',
      cancelUrl: 'https://app.test/billing',
    };

    it('returns a session id and an https checkout address', async () => {
      const result = await setup.working().createCheckout(request);
      expect(
        result.ok && result.value.sessionId.length > 0 && result.value.url.startsWith('https://'),
      ).toBe(true);
    });

    const { failing } = setup;
    if (failing !== undefined) {
      it('maps failures to typed errors', async () => {
        expect(await failing().createCheckout(request)).toEqual({
          ok: false,
          error: { code: 'unavailable' },
        });
      });
    }
  });
}

export function billingEventsContract(
  name: string,
  setup: {
    readonly make: () => BillingEvents;
    /** A payload and valid signature that represent `event`. */
    readonly sign: (event: BillingEvent) => {
      readonly payload: string;
      readonly signature: string;
    };
    readonly unsupportedPayload: () => { readonly payload: string; readonly signature: string };
  },
): void {
  describe(`${name} (BillingEvents contract)`, () => {
    const events: BillingEvent[] = [
      {
        type: 'checkout_completed',
        clientReference: 'sub-1' as SubscriptionId,
        schoolId: 'school-1' as SchoolId,
        externalId: 'ext-1',
        planId: 'school',
        quantity: 12,
        currentPeriodEnd: new Date('2027-09-01T00:00:00Z'),
        paid: false,
      },
      {
        type: 'checkout_completed',
        clientReference: 'sub-2' as SubscriptionId,
        schoolId: 'school-2' as SchoolId,
        externalId: 'ext-2',
        planId: 'individual_monthly',
        quantity: 1,
        currentPeriodEnd: new Date('2027-10-01T00:00:00Z'),
        paid: true,
      },
      {
        type: 'renewed',
        externalId: 'ext-1',
        currentPeriodEnd: new Date('2028-09-01T00:00:00Z'),
        paid: true,
      },
      {
        type: 'renewed',
        externalId: 'ext-1',
        currentPeriodEnd: new Date('2027-10-01T00:00:00Z'),
        paid: false,
      },
      { type: 'payment_failed', externalId: 'ext-1' },
      { type: 'canceled', externalId: 'ext-1' },
    ];

    it.each(events)('translates a signed $type event', (event) => {
      const { payload, signature } = setup.sign(event);
      expect(setup.make().parseWebhook(payload, signature)).toEqual({ ok: true, value: event });
    });

    it('rejects a bad signature', () => {
      const { payload } = setup.sign({ type: 'canceled', externalId: 'ext-1' });
      expect(setup.make().parseWebhook(payload, 'forged')).toEqual({
        ok: false,
        error: { code: 'invalid_signature' },
      });
    });

    it('reports events we do not handle', () => {
      const { payload, signature } = setup.unsupportedPayload();
      expect(setup.make().parseWebhook(payload, signature)).toEqual({
        ok: false,
        error: { code: 'unsupported_event' },
      });
    });
  });
}

export function billingRewardsContract(
  name: string,
  setup: {
    readonly working: () => BillingRewards;
    /** Omitted for a stand-in that cannot fail. */
    readonly failing?: () => BillingRewards;
  },
): void {
  describe(`${name} (BillingRewards contract)`, () => {
    const until = new Date('2027-01-15T00:00:00Z');

    it('moves the next charge of a subscription', async () => {
      expect(await setup.working().delayNextCharge('ext-1', until)).toEqual({
        ok: true,
        value: null,
      });
    });

    const { failing } = setup;
    if (failing !== undefined) {
      it('reports a provider that cannot be reached as unavailable', async () => {
        expect(await failing().delayNextCharge('ext-1', until)).toEqual({
          ok: false,
          error: { code: 'unavailable' },
        });
      });
    }
  });
}

export function subscriptionRenewalContract(
  name: string,
  setup: {
    readonly working: () => SubscriptionRenewal;
    /** Omitted for a stand-in that cannot fail. */
    readonly failing?: () => SubscriptionRenewal;
  },
): void {
  describe(`${name} (SubscriptionRenewal contract)`, () => {
    it('stops a subscription renewing and turns renewal back on', async () => {
      const renewal = setup.working();
      expect(await renewal.stopRenewal('ext-1')).toEqual({ ok: true, value: null });
      expect(await renewal.resumeRenewal('ext-1')).toEqual({ ok: true, value: null });
    });

    const { failing } = setup;
    if (failing !== undefined) {
      it('reports a provider that cannot be reached as unavailable', async () => {
        const unavailable = { ok: false, error: { code: 'unavailable' } };
        expect(await failing().stopRenewal('ext-1')).toEqual(unavailable);
        expect(await failing().resumeRenewal('ext-1')).toEqual(unavailable);
      });
    }
  });
}

export function billingPortalContract(
  name: string,
  setup: {
    readonly working: () => BillingPortal;
    /** Omitted for a stand-in that cannot fail. */
    readonly failing?: () => BillingPortal;
  },
): void {
  describe(`${name} (BillingPortal contract)`, () => {
    it('gives a link to the billing page for a paid subscription', async () => {
      const opened = await setup.working().openPortal('ext-1', 'https://app.test/en/app/billing');
      expect(opened.ok && opened.value.url.startsWith('http')).toBe(true);
    });

    const { failing } = setup;
    if (failing !== undefined) {
      it('reports a provider that cannot be reached as unavailable', async () => {
        expect(await failing().openPortal('ext-1', 'https://app.test/en/app/billing')).toEqual({
          ok: false,
          error: { code: 'unavailable' },
        });
      });
    }
  });
}
