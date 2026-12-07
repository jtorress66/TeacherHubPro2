import { z } from 'zod';
import { err, ok, type Result } from '@thp/domain';
import type { HealthSourceError, MonthToDateBill } from '@thp/ports';

export interface BunnyMonthBillConfig {
  /** The Bunny account API key (Account settings → API), needs only billing read access. */
  readonly apiKey: string;
  readonly timeoutMs?: number;
  /** Gets one line when Bunny refuses, with its reason; never the key. */
  readonly log?: (line: string) => void;
}

const billing = z.object({ ThisMonthCharges: z.number() });

/** Bunny's error message from a refused request, or nothing. */
async function reasonOf(response: Response): Promise<string> {
  const body = (await response.json().catch(() => null)) as { Message?: unknown } | null;
  return typeof body?.Message === 'string' ? `, ${body.Message.slice(0, 300)}` : '';
}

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
      if (!response.ok) {
        const reason = await reasonOf(response);
        const hint =
          response.status === 401 || response.status === 403
            ? ' BUNNY_API_KEY must be the account API key.'
            : '';
        this.config.log?.(
          `Reading the Bunny bill failed: HTTP ${String(response.status)}${reason}.${hint}\n`,
        );
        return err('unavailable');
      }
      const parsed = billing.safeParse(await response.json());
      return parsed.success
        ? ok(Math.round(parsed.data.ThisMonthCharges * 100))
        : err('unavailable');
    } catch {
      return err('unavailable');
    }
  }
}
