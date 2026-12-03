import { costMicros, type AiPrice } from '@thp/domain';
import type { AiCostMeter, LlmUsage } from '@thp/ports';

/**
 * Prices each reply's tokens. Wire `add` as a `UsageReportingLlmClient`'s report, and give the
 * meter to the task that wants to know what its AI calls cost.
 */
export class TokenCostMeter implements AiCostMeter {
  private total = 0;

  constructor(private readonly price: AiPrice) {}

  readonly add = (usage: LlmUsage): void => {
    this.total += costMicros(usage, this.price);
  };

  start(): void {
    this.total = 0;
  }

  spentMicros(): number {
    return this.total;
  }
}
