import { describe, expect, it } from 'vitest';
import {
  aiPrices,
  budgetLeftMicros,
  briefDay,
  businessCapCents,
  briefIsDue,
  costMicros,
  monthOf,
  redactContact,
  writingIsStale,
} from '../index.ts';

const pr = 'America/Puerto_Rico';

describe('the morning brief’s day and time', () => {
  it('names the day by the owner’s clock, not by UTC', () => {
    // 02:30 UTC on Dec 3 is still 22:30 on Dec 2 in Puerto Rico (UTC-4).
    expect(briefDay(new Date('2026-12-03T02:30:00Z'), pr)).toBe('2026-12-02');
    expect(briefDay(new Date('2026-12-03T12:00:00Z'), pr)).toBe('2026-12-03');
  });

  it('is due from 7:00 in the owner’s time zone', () => {
    expect(briefIsDue(new Date('2026-12-03T10:59:00Z'), pr)).toBe(false); // 6:59
    expect(briefIsDue(new Date('2026-12-03T11:00:00Z'), pr)).toBe(true); // 7:00
    expect(briefIsDue(new Date('2026-12-04T03:00:00Z'), pr)).toBe(true); // 23:00
  });

  it('treats a brief stuck "writing" for over 15 minutes as failed, so it can run again', () => {
    const started = new Date('2026-12-03T11:00:00Z');
    expect(writingIsStale(started, new Date('2026-12-03T11:14:00Z'))).toBe(false);
    expect(writingIsStale(started, new Date('2026-12-03T11:16:00Z'))).toBe(true);
  });

  it('names the month by the owner’s clock, for the monthly budget', () => {
    expect(monthOf(new Date('2026-12-01T02:00:00Z'), pr)).toBe('2026-11');
    expect(monthOf(new Date('2026-12-01T12:00:00Z'), pr)).toBe('2026-12');
  });
});

describe('what the AI may read from a visitor’s chat question', () => {
  it('removes email addresses and phone numbers', () => {
    expect(redactContact('Write me at ana.r@school.edu or 787-555-0199 please')).toBe(
      'Write me at [email] or [phone] please',
    );
    expect(redactContact('Call +1 (787) 555 0199')).toBe('Call [phone]');
  });

  it('keeps ordinary numbers like prices, grades and years', () => {
    expect(redactContact('Is it $12 a month for grade 5 in 2026?')).toBe(
      'Is it $12 a month for grade 5 in 2026?',
    );
  });

  it('trims long messages to 200 characters', () => {
    const long = 'a'.repeat(300);
    expect(redactContact(long)).toHaveLength(200);
  });
});

describe('the cost of an AI call', () => {
  it('prices input, output and cache tokens from the model’s price list', () => {
    const price = aiPrices['claude-sonnet-5-5'];
    // 1M input = $2, 1M output = $10, 1M cache writes = $2.50, 1M cache reads = $0.10.
    expect(
      costMicros(
        { inputTokens: 1_000_000, outputTokens: 0, cacheReadTokens: 0, cacheWriteTokens: 0 },
        price,
      ),
    ).toBe(2_000_000);
    expect(
      costMicros(
        { inputTokens: 4000, outputTokens: 800, cacheReadTokens: 1000, cacheWriteTokens: 1000 },
        price,
      ),
    ).toBe(4000 * 2 + 800 * 10 + 1000 * 0.1 + 1000 * 2.5);
  });

  it('counts what is left of the monthly cap, never below zero', () => {
    expect(budgetLeftMicros(1_000_000, 2500)).toBe(24_000_000);
    expect(budgetLeftMicros(30_000_000, 2500)).toBe(0);
  });
});

describe('the monthly AI budget setting', () => {
  it('is $25 unless set, and 0 switches the assistant’s AI off', () => {
    expect(businessCapCents(undefined)).toBe(2500);
    expect(businessCapCents('  ')).toBe(2500);
    expect(businessCapCents('5000')).toBe(5000);
    expect(businessCapCents('0')).toBe(0);
  });

  it('ignores a setting that is not whole cents', () => {
    expect(businessCapCents('25.00')).toBe(2500);
    expect(businessCapCents('-1')).toBe(2500);
    expect(businessCapCents('$50')).toBe(2500);
  });
});
