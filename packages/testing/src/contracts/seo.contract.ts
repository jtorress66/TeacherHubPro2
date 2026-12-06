import { describe, expect, it } from 'vitest';
import { maxSeoRows, seoWindows, type LocalDate, type SnippetFix } from '@thp/domain';
import type {
  PageSpeedSource,
  SearchPerformanceSource,
  SeoReportRepository,
  SiteAuditRepository,
  SiteReader,
  SnippetFixRepository,
} from '@thp/ports';
import { anSeoReport, aSiteAudit, aSnippetFix } from '../fakes/seo.ts';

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

export function siteAuditRepositoryContract(
  name: string,
  make: () => Promise<SiteAuditRepository>,
): void {
  describe(`${name} (SiteAuditRepository contract)`, () => {
    it('keeps audits and gives back the newest', async () => {
      const audits = await make();
      const newer = aSiteAudit({ day: day('2026-12-08') });
      await audits.save(newer);
      await audits.save(aSiteAudit());
      expect(await audits.latest()).toEqual(newer);
    });

    it('replaces the day’s audit when it runs again, keeping failures', async () => {
      const audits = await make();
      await audits.save(aSiteAudit());
      const failed = aSiteAudit({
        sample: true,
        fetchedAt: new Date('2026-12-01T15:00:00Z'),
        pages: { ok: false, error: 'unavailable' },
        speed: { ok: false, error: 'not_connected' },
      });
      await audits.save(failed);
      expect(await audits.latest()).toEqual(failed);
    });

    it('keeps a page whose speed could not be checked', async () => {
      const audits = await make();
      const partial = aSiteAudit({
        speed: { ok: true, value: [{ url: 'https://teacherhubpro.com/es', scores: null }] },
      });
      await audits.save(partial);
      expect(await audits.latest()).toEqual(partial);
    });

    it('has nothing before the first audit', async () => {
      expect(await (await make()).latest()).toBeNull();
    });
  });
}

/**
 * For a website reader: `make` reads a site with pages; `missing` is an address on it that does
 * not answer at all.
 */
export function siteReaderContract(name: string, make: () => SiteReader, missing: string): void {
  describe(`${name} (SiteReader contract)`, () => {
    it('lists the sitemap’s pages on the site, and reads what each tells search engines', async () => {
      const reader = make();
      const urls = await reader.pageUrls();
      expect(urls.ok && urls.value.length).toBeGreaterThan(0);
      if (!urls.ok) return;
      expect(urls.value.every((url) => url.startsWith(reader.siteUrl))).toBe(true);
      const [first = ''] = urls.value;
      const page = await reader.readPage(first);
      expect(page.ok).toBe(true);
      if (!page.ok) return;
      expect(page.value.url).toBe(first);
      expect(page.value.status).toBe(200);
      expect(page.value.words).toBeGreaterThanOrEqual(0);
    });

    it('says a page could not be reached instead of throwing', async () => {
      expect(await make().readPage(missing)).toEqual({
        ok: false,
        error: 'unreachable',
        url: missing,
      });
    });
  });
}

/** For a PageSpeed checker: `make` has a working key, `refused` one that is refused. */
export function pageSpeedSourceContract(
  name: string,
  make: () => PageSpeedSource,
  refused: () => PageSpeedSource,
): void {
  describe(`${name} (PageSpeedSource contract)`, () => {
    const url = 'https://teacherhubpro.com/en';

    it('gives scores from 0 to 100 and the main content’s time and layout shift', async () => {
      const result = await make().check(url);
      expect(result.ok).toBe(true);
      if (!result.ok) return;
      for (const score of [result.value.performance, result.value.seo]) {
        expect(score).toBeGreaterThanOrEqual(0);
        expect(score).toBeLessThanOrEqual(100);
      }
      expect(result.value.lcpMs).toBeGreaterThan(0);
      expect(result.value.cls).toBeGreaterThanOrEqual(0);
    });

    it('says the key was refused instead of throwing', async () => {
      expect(await refused().check(url)).toEqual({ ok: false, error: 'unauthorized' });
    });
  });
}

export function snippetFixRepositoryContract(
  name: string,
  make: () => Promise<SnippetFixRepository>,
): void {
  describe(`${name} (SnippetFixRepository contract)`, () => {
    it('keeps drafts, finds one, and lists those waiting, oldest first', async () => {
      const fixes = await make();
      const older = aSnippetFix({ id: 'fix-a', createdAt: new Date('2026-12-01T10:00:00Z') });
      const newer = aSnippetFix({
        id: 'fix-b',
        postId: 'post-2' as SnippetFix['postId'],
        locale: 'zh',
        reasons: ['low_clicks'],
        createdAt: new Date('2026-12-02T10:00:00Z'),
      });
      const done = aSnippetFix({
        id: 'fix-c',
        status: 'applied',
        decidedAt: new Date('2026-12-02T11:00:00Z'),
      });
      await fixes.saveAll([newer, older, done]);
      expect(await fixes.findById('fix-b')).toEqual(newer);
      expect(await fixes.findById('nope')).toBeNull();
      expect((await fixes.listPending()).map((f) => f.id)).toEqual(['fix-a', 'fix-b']);

      await fixes.saveAll([
        { ...older, status: 'dismissed', decidedAt: new Date('2026-12-03T00:00:00Z') },
      ]);
      expect((await fixes.listPending()).map((f) => f.id)).toEqual(['fix-b']);
    });

    it('holds post versions waiting for a decision or decided on lately', async () => {
      const fixes = await make();
      await fixes.saveAll([
        aSnippetFix({ id: 'waiting', postId: 'p1' as SnippetFix['postId'] }),
        aSnippetFix({
          id: 'lately',
          postId: 'p2' as SnippetFix['postId'],
          locale: 'es',
          status: 'dismissed',
          decidedAt: new Date('2026-12-10T00:00:00Z'),
        }),
        aSnippetFix({
          id: 'long-ago',
          postId: 'p3' as SnippetFix['postId'],
          status: 'applied',
          decidedAt: new Date('2026-10-01T00:00:00Z'),
        }),
      ]);
      const holds = await fixes.holds(new Date('2026-11-15T00:00:00Z'));
      expect([...holds].sort((a, b) => a.postId.localeCompare(b.postId))).toEqual([
        { postId: 'p1', locale: 'en' },
        { postId: 'p2', locale: 'es' },
      ]);
    });

    it('remembers the audit the last run drafted for', async () => {
      const fixes = await make();
      expect(await fixes.lastRunAuditDay()).toBeNull();
      await fixes.markRun(day('2026-12-01'));
      await fixes.markRun(day('2026-12-08'));
      expect(await fixes.lastRunAuditDay()).toBe('2026-12-08');
    });
  });
}
