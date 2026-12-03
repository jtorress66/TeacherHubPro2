import { describe, expect, it } from 'vitest';
import { aiPrices } from '@thp/domain';
import { TokenCostMeter } from '../src/ai/token-cost-meter.ts';

describe('TokenCostMeter', () => {
  it('adds up the cost of each reply since it was started', () => {
    const meter = new TokenCostMeter(aiPrices['claude-sonnet-5-5']);
    const usage = { inputTokens: 1000, outputTokens: 100, cacheReadTokens: 0, cacheWriteTokens: 0 };
    meter.add(usage);
    meter.start();
    expect(meter.spentMicros()).toBe(0);
    meter.add(usage);
    meter.add(usage);
    expect(meter.spentMicros()).toBe(2 * (1000 * 2 + 100 * 10));
  });
});
