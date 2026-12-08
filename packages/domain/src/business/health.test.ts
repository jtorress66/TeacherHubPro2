import { describe, expect, it } from 'vitest';
import type { LocalDate } from '../shared/local-date.ts';
import {
  billCentsBetween,
  checkFixedCost,
  healthRefreshIsDue,
  healthWeekOf,
  weeklyReportDue,
  monthlyValueCents,
  netIncomeCents,
  weekProfit,
  weeklyShareCents,
  type HealthWeek,
} from './health.ts';

const day = (d: string) => d as LocalDate;

describe('monthlyValueCents', () => {
  it('turns each plan into what it brings in a month', () => {
    expect(monthlyValueCents('individual_monthly', 1)).toBe(999);
    expect(monthlyValueCents('individual_yearly', 1)).toBe(658); // $79 / 12, rounded
    expect(monthlyValueCents('school', 12)).toBe(7200);
    expect(monthlyValueCents('district', 100)).toBe(40000);
  });
});

describe('fixed costs', () => {
  it('takes a name and a monthly amount in dollars, and refuses anything else', () => {
    expect(checkFixedCost({ name: '  Render ', dollars: '25' })).toEqual({
      ok: true,
      value: { name: 'Render', monthlyCents: 2500 },
    });
    expect(checkFixedCost({ name: 'Hostinger', dollars: '$3.99' })).toEqual({
      ok: true,
      value: { name: 'Hostinger', monthlyCents: 399 },
    });
    expect(checkFixedCost({ name: '', dollars: '5' })).toMatchObject({
      ok: false,
      error: { field: 'name' },
    });
    for (const dollars of ['', 'abc', '-3', '100001', '1.234']) {
      expect(checkFixedCost({ name: 'X', dollars }), dollars).toMatchObject({
        ok: false,
        error: { field: 'dollars' },
      });
    }
  });

  it('spreads a monthly cost over the weeks of the year', () => {
    expect(weeklyShareCents(5200)).toBe(1200);
    expect(weeklyShareCents(999)).toBe(231);
  });
});

describe('the week and when to refresh', () => {
  it('starts each week on Monday, Puerto Rico time', () => {
    // 03:00 UTC on Monday 2026-12-07 is still 23:00 on Sunday the 6th in Puerto Rico.
    expect(healthWeekOf(new Date('2026-12-07T03:00:00Z'))).toBe('2026-11-30');
    expect(healthWeekOf(new Date('2026-12-07T12:00:00Z'))).toBe('2026-12-07');
    expect(healthWeekOf(new Date('2026-12-13T23:00:00Z'))).toBe('2026-12-07');
  });

  it('refreshes once a day from 6:00 Puerto Rico time', () => {
    const at = (iso: string) => new Date(iso);
    expect(healthRefreshIsDue(at('2026-12-07T09:59:00Z'), null)).toBe(false); // 5:59
    expect(healthRefreshIsDue(at('2026-12-07T10:00:00Z'), null)).toBe(true);
    expect(healthRefreshIsDue(at('2026-12-07T15:00:00Z'), at('2026-12-07T10:01:00Z'))).toBe(false);
    expect(healthRefreshIsDue(at('2026-12-08T10:30:00Z'), at('2026-12-07T10:01:00Z'))).toBe(true);
  });
});

describe('billCentsBetween', () => {
  it('adds up what a month-to-date bill grew by between two days, across a new month', () => {
    const readings = [
      { day: day('2026-11-28'), monthCents: 900 },
      { day: day('2026-11-29'), monthCents: 950 },
      { day: day('2026-11-30'), monthCents: 1000 },
      // A new month starts again from zero.
      { day: day('2026-12-01'), monthCents: 40 },
      { day: day('2026-12-02'), monthCents: 90 },
    ];
    // From the 29th to the 2nd: 50 + 50 + 40 + 50.
    expect(billCentsBetween(readings, day('2026-11-29'), day('2026-12-02'))).toBe(190);
  });

  it('knows nothing without a reading from before the first day', () => {
    expect(
      billCentsBetween(
        [{ day: day('2026-12-02'), monthCents: 90 }],
        day('2026-12-02'),
        day('2026-12-08'),
      ),
    ).toBeNull();
  });
});

describe('weekProfit', () => {
  const week = (overrides: Partial<HealthWeek> = {}): HealthWeek => ({
    week: day('2026-11-30'),
    income: { grossCents: 10000, feeCents: 320, refundCents: 999 },
    claudeCents: 412,
    bunnyCents: 150,
    sources: { income: 'live', claude: 'live', bunny: 'live' },
    updatedAt: new Date('2026-12-07T10:00:00Z'),
    ...overrides,
  });

  it('is what customers paid less fees, refunds and every cost', () => {
    expect(netIncomeCents({ grossCents: 10000, feeCents: 320, refundCents: 999 })).toBe(8681);
    expect(weekProfit(week(), 2300)).toEqual({ cents: 8681 - 412 - 150 - 2300, complete: true });
  });

  it('says when a source is not connected, so the profit is not the whole story', () => {
    expect(weekProfit(week({ claudeCents: null }), 0)).toEqual({
      cents: 8681 - 150,
      complete: false,
    });
    expect(weekProfit(week({ income: null }), 100)).toEqual({
      cents: -412 - 150 - 100,
      complete: false,
    });
  });
});

describe('weeklyReportDue', () => {
  const at = (iso: string) => new Date(iso);

  it('is last week, from Monday 7:00 Puerto Rico time, until it has been sent', () => {
    // Monday 2026-12-07 6:59 and 7:00 in Puerto Rico.
    expect(weeklyReportDue(at('2026-12-07T10:59:00Z'), null)).toBeNull();
    expect(weeklyReportDue(at('2026-12-07T11:00:00Z'), null)).toBe('2026-11-30');
    // Still due on Tuesday if Monday's was missed; not once sent.
    expect(weeklyReportDue(at('2026-12-08T15:00:00Z'), null)).toBe('2026-11-30');
    expect(weeklyReportDue(at('2026-12-08T15:00:00Z'), '2026-11-30' as LocalDate)).toBeNull();
    // The next Monday asks for the next week.
    expect(weeklyReportDue(at('2026-12-14T12:00:00Z'), '2026-11-30' as LocalDate)).toBe(
      '2026-12-07',
    );
  });
});
