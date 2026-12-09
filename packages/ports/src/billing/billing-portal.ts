import type { Result } from '@thp/domain';
import type { BillingError } from './checkout-sessions.ts';

/**
 * The payment provider's own billing page for a paid subscription, where its payer updates the
 * card, downloads receipts or cancels.
 */
export interface BillingPortal {
  /** A one-time link to that page, which sends them back to `returnUrl`. */
  openPortal(externalId: string, returnUrl: string): Promise<Result<{ url: string }, BillingError>>;
}
