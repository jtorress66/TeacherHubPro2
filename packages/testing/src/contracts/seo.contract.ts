import { describe, expect, it } from 'vitest';
import { maxSeoRows, seoWindows, type LocalDate } from '@thp/domain';
import type { SearchPerformanceSource, SeoReportRepository } from '@thp/ports';
import { anSeoReport } from '../fakes/seo.ts';

const day = (d: string) => d as LocalDate;

export function seoReportRepositoryContract(
  name: string,
  make: () => Promise<SeoReportRepository>,
): void {
  describe(`${name} (SeoReportRepository contract)`, () => {
    it('keeps a report and gives back the newest one of a source', async () => {
      const reports = await make();
      const older = anSeoReport({ day: day('2026-12-03') });
      const newer = anSeoReport({ day: day('2026-12-04') });
      await reports.save(newer);
      await reports.save(older);
      await reports.save(anSeoReport({ source: 'bing', day: day('2026-12-05'), sample: true }));
      expect(await reports.latest('google')).toEqual(newer);
      expect((await reports.latest('bing'))?.sample).toBe(true);
    });

    it('replaces the day’s report when the numbers are collected again, keeping a failure', async () => {
      const reports = await make();
      await reports.save(anSeoReport());
      const failed = anSeoReport({
        fetchedAt: new Date('2026-12-04T15:00:00Z'),
        result: { ok: false, error: 'unauthorized' },
      });
      await reports.save(failed);
      expect(await reports.latest('google')).toEqual(failed);
    });

    it('has nothing for a source never collected', async () => {
      const reports = await make();
      expect(await reports.latest('bing')).toBeNull();
    });
  });
}

/**
 * For a search engine adapter: `make` talks to an account that has numbers, `refused` to one
 * whose key is refused.
 */
export function searchPerformanceSourceContract(
  name: string,
  make: () => SearchPerformanceSource,
  refused: () => SearchPerformanceSource,
): void {
  describe(`${name} (SearchPerformanceSource contract)`, () => {
    const windows = seoWindows(day('2026-12-04'));

    it('gives both windows’ totals and the most clicked searches and pages first', async () => {
      const result = await make().performance(windows);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      const { current, previous, queries, pages } = result.value;
      for (const totals of [current, previous]) {
        expect(totals.clicks).toBeGreaterThanOrEqual(0);
        expect(totals.impressions).toBeGreaterThanOrEqual(totals.clicks);
      }
      for (const rows of [queries, pages]) {
        expect(rows.length).toBeGreaterThan(0);
        expect(rows.length).toBeLessThanOrEqual(maxSeoRows);
        const clicks = rows.map((row) => row.clicks);
        expect(clicks).toEqual([...clicks].sort((a, b) => b - a));
      }
      expect(pages.every((page) => page.key.startsWith('https://'))).toBe(true);
    });

    it('says the key was refused instead of throwing', async () => {
      expect(await refused().performance(windows)).toEqual({ ok: false, error: 'unauthorized' });
    });
  });
}
