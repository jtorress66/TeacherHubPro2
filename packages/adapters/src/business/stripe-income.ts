import type Stripe from 'stripe';
import { err, ok, type Income, type Result } from '@thp/domain';
import type { HealthSourceError, IncomeSource } from '@thp/ports';

/** Payments that bring money in, and refunds that give it back (Stripe balance transactions). */
const paymentTypes = new Set(['charge', 'payment']);
const refundTypes = new Set(['refund', 'payment_refund']);

/**
 * What customers paid in a period, from the Stripe account's balance transactions in US dollars:
 * payments and their fees, Stripe's own fees, and refunds. Payouts to the bank are not income.
 */
export class StripeIncome implements IncomeSource {
  readonly sample = false;

  constructor(private readonly stripe: Stripe) {}

  async incomeBetween(from: Date, to: Date): Promise<Result<Income, HealthSourceError>> {
    let grossCents = 0;
    let feeCents = 0;
    let refundCents = 0;
    try {
      const list = this.stripe.balanceTransactions.list({
        created: { gte: Math.floor(from.getTime() / 1000), lt: Math.floor(to.getTime() / 1000) },
        limit: 100,
      });
      for await (const tx of list) {
        if (tx.currency !== 'usd') continue;
        if (paymentTypes.has(tx.type)) {
          grossCents += tx.amount;
          feeCents += tx.fee;
        } else if (refundTypes.has(tx.type)) {
          refundCents += -tx.amount;
          feeCents += tx.fee;
        } else if (tx.type === 'stripe_fee') {
          feeCents += -tx.amount;
        }
      }
    } catch {
      return err('unavailable');
    }
    return ok({ grossCents, feeCents, refundCents });
  }
}
