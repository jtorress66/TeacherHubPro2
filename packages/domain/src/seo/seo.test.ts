import { describe, expect, it } from 'vitest';
import {
  almostPageOne,
  briefSeo,
  clickRate,
  percentChange,
  seoCollectIsDue,
  seoWindows,
  topRowsIn,
  totalsIn,
  type LocalDate,
  type SearchPerformance,
  type SeoReport,
} from '../index.ts';

const pr = 'America/Puerto_Rico';
const day = (d: string) => d as LocalDate;

const performance = (overrides: Partial<SearchPerformance> = {}): SearchPerformance => ({
  current: { clicks: 120, impressions: 4000, position: 14.26 },
  previous: { clicks: 100, impressions: 5000, position: 15.1 },
  queries: [],
  pages: [],
  ...overrides,
});

const report = (overrides: Partial<SeoReport> = {}): SeoReport => ({
  source: 'google',
  day: day('2026-12-04'),
  fetchedAt: new Date('2026-12-04T10:00:00Z'),
  sample: false,
  result: { ok: true, value: performance() },
  ...overrides,
});

describe('the SEO windows', () => {
  it('compares the last 28 settled days with the 28 before, ending three days ago', () => {
    expect(seoWindows(day('2026-12-04'))).toEqual({
      current: { from: day('2026-11-04'), to: day('2026-12-01') },
      previous: { from: day('2026-10-07'), to: day('2026-11-03') },
    });
  });
});

describe('collecting SEO data', () => {
  it('is due once a day from 6:00 by the owner’s clock', () => {
    const sixAm = new Date('2026-12-04T10:00:00Z');
    expect(seoCollectIsDue(new Date('2026-12-04T09:59:00Z'), null, pr)).toBe(false);
    expect(seoCollectIsDue(sixAm, null, pr)).toBe(true);
    expect(seoCollectIsDue(sixAm, report({ day: day('2026-12-03') }), pr)).toBe(true);
    expect(seoCollectIsDue(sixAm, report(), pr)).toBe(false);
  });

  it('does not try again the same day after a source failed, so a broken key never loops', () => {
    const failed = report({ result: { ok: false, error: 'unauthorized' } });
    expect(seoCollectIsDue(new Date('2026-12-04T15:00:00Z'), failed, pr)).toBe(false);
  });
});

describe('search numbers', () => {
  it('works out the click rate, 0 with no impressions', () => {
    expect(clickRate({ clicks: 30, impressions: 1000, position: null })).toBe(0.03);
    expect(clickRate({ clicks: 0, impressions: 0, position: null })).toBe(0);
  });

  it('gives the change in whole percent, or nothing when there was nothing before', () => {
    expect(percentChange(120, 100)).toBe(20);
    expect(percentChange(4000, 5000)).toBe(-20);
    expect(percentChange(2, 3)).toBe(-33);
    expect(percentChange(5, 0)).toBeNull();
  });

  it('adds up dated rows inside a window, leaving the rest out', () => {
    const rows = [
      { date: day('2026-11-03'), key: 'a', clicks: 50, impressions: 500 },
      { date: day('2026-11-04'), key: 'a', clicks: 2, impressions: 40 },
      { date: day('2026-11-20'), key: 'b', clicks: 3, impressions: 60 },
      { date: day('2026-12-01'), key: 'a', clicks: 1, impressions: 10 },
      { date: day('2026-12-02'), key: 'c', clicks: 9, impressions: 90 },
    ];
    const window = { from: day('2026-11-04'), to: day('2026-12-01') };
    expect(totalsIn(rows, window)).toEqual({ clicks: 6, impressions: 110, position: null });
    expect(topRowsIn(rows, window, 10)).toEqual([
      { key: 'b', clicks: 3, impressions: 60, position: null },
      { key: 'a', clicks: 3, impressions: 50, position: null },
    ]);
    expect(topRowsIn(rows, window, 1)).toHaveLength(1);
  });
});

describe('searches almost on page 1', () => {
  it('lists searches at positions 8 to 20, the most seen first', () => {
    const rows = [
      { key: 'plan de clases', clicks: 1, impressions: 300, position: 9.2 },
      { key: 'teacherhubpro', clicks: 40, impressions: 500, position: 1.1 },
      { key: 'rubric maker', clicks: 0, impressions: 800, position: 18 },
      { key: 'far away', clicks: 0, impressions: 900, position: 35 },
      { key: 'no position', clicks: 0, impressions: 999, position: null },
      { key: 'lesson plan', clicks: 0, impressions: 300, position: 12 },
    ];
    expect(almostPageOne(rows, 5).map((r) => r.key)).toEqual([
      'rubric maker',
      'lesson plan',
      'plan de clases',
    ]);
    expect(almostPageOne(rows, 1)).toHaveLength(1);
  });
});

describe('the SEO lines of the morning brief', () => {
  it('gives each working source’s 28 days, the change and the searches almost on page 1', () => {
    const google = report({
      result: {
        ok: true,
        value: performance({
          queries: [{ key: 'plan de clases', clicks: 1, impressions: 300, position: 9.24 }],
        }),
      },
    });
    expect(briefSeo([google])).toEqual([
      {
        source: 'google',
        sample: false,
        last28Days: { clicks: 120, impressions: 4000, averagePosition: 14.3 },
        changePercent: { clicks: 20, impressions: -20 },
        almostPageOne: [{ search: 'plan de clases', position: 9.2, impressions: 300 }],
      },
    ]);
  });

  it('leaves out a source that failed or is not connected', () => {
    const bing = report({ source: 'bing', result: { ok: false, error: 'not_connected' } });
    expect(briefSeo([bing])).toEqual([]);
  });

  it('gives no position when the source has none', () => {
    const bing = report({
      source: 'bing',
      result: {
        ok: true,
        value: performance({ current: { clicks: 3, impressions: 70, position: null } }),
      },
    });
    expect(briefSeo([bing])[0]?.last28Days.averagePosition).toBeNull();
  });
});
