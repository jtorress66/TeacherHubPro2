import type Stripe from 'stripe';
import { err, ok, type Result } from '@thp/domain';
import type { BillingError, BillingPortal } from '@thp/ports';

/**
 * Stripe's customer portal for the customer who pays a subscription: card, receipts and
 * cancelling, as set up in Stripe under Settings → Billing → Customer portal.
 */
export class StripeBillingPortal implements BillingPortal {
  constructor(private readonly stripe: Stripe) {}

  async openPortal(
    externalId: string,
    returnUrl: string,
  ): Promise<Result<{ url: string }, BillingError>> {
    try {
      const subscription = await this.stripe.subscriptions.retrieve(externalId);
      const customer =
        typeof subscription.customer === 'string'
          ? subscription.customer
          : subscription.customer.id;
      const session = await this.stripe.billingPortal.sessions.create({
        customer,
        return_url: returnUrl,
      });
      return ok({ url: session.url });
    } catch {
      return err({ code: 'unavailable' });
    }
  }
}
