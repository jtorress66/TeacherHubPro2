import { err, ok, type Income, type Result } from '@thp/domain';
import type { AiCostSource, HealthSourceError, IncomeSource, MonthToDateBill } from '@thp/ports';

// Stand-ins: made-up numbers, shown as "Sample", while developing and testing; and "Not
// connected" in production until the founder adds the key.

const dayMs = 24 * 60 * 60 * 1000;
const days = (from: Date, to: Date) => Math.max((to.getTime() - from.getTime()) / dayMs, 0);

/** About two $9.99 teachers a day, with Stripe's fee. */
export class SampleIncomeSource implements IncomeSource {
  readonly sample = true;

  incomeBetween(from: Date, to: Date): Promise<Result<Income, HealthSourceError>> {
    const payments = Math.round(days(from, to) * 2);
    return Promise.resolve(
      ok({ grossCents: payments * 999, feeCents: payments * 59, refundCents: 0 }),
    );
  }
}

/** About 60 cents of Claude a day. */
export class SampleAiCostSource implements AiCostSource {
  readonly sample = true;

  costCentsBetween(from: Date, to: Date): Promise<Result<number, HealthSourceError>> {
    return Promise.resolve(ok(Math.round(days(from, to) * 60)));
  }
}

/** A Bunny bill that grows a little each day of the month. */
export class SampleMonthToDateBill implements MonthToDateBill {
  readonly sample = true;

  constructor(private readonly now: () => Date = () => new Date()) {}

  monthToDateCents(): Promise<Result<number, HealthSourceError>> {
    return Promise.resolve(ok(this.now().getUTCDate() * 15));
  }
}

/** Every source before its key is added. */
export class UnconnectedHealthSource implements IncomeSource, AiCostSource, MonthToDateBill {
  readonly sample = false;

  incomeBetween(): Promise<Result<Income, HealthSourceError>> {
    return Promise.resolve(err('not_connected'));
  }

  costCentsBetween(): Promise<Result<number, HealthSourceError>> {
    return Promise.resolve(err('not_connected'));
  }

  monthToDateCents(): Promise<Result<number, HealthSourceError>> {
    return Promise.resolve(err('not_connected'));
  }
}
