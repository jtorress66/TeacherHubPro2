import { z } from 'zod';
import { err, ok, type Result } from '@thp/domain';
import type { HealthSourceError, MonthToDateBill } from '@thp/ports';

export interface BunnyMonthBillConfig {
  /** The Bunny account API key (Account settings → API), needs only billing read access. */
  readonly apiKey: string;
  readonly timeoutMs?: number;
}

const billing = z.object({ ThisMonthCharges: z.number() });

/** The Bunny account's charges so far this month (Bunny's billing details, in dollars). */
export class BunnyMonthBill implements MonthToDateBill {
  readonly sample = false;

  constructor(private readonly config: BunnyMonthBillConfig) {}

  async monthToDateCents(): Promise<Result<number, HealthSourceError>> {
    try {
      const response = await fetch('https://api.bunny.net/billing', {
        headers: { AccessKey: this.config.apiKey, accept: 'application/json' },
        signal: AbortSignal.timeout(this.config.timeoutMs ?? 30_000),
      });
      if (!response.ok) return err('unavailable');
      const parsed = billing.safeParse(await response.json());
      return parsed.success
        ? ok(Math.round(parsed.data.ThisMonthCharges * 100))
        : err('unavailable');
    } catch {
      return err('unavailable');
    }
  }
}
