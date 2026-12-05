import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { seoWindows, type LocalDate } from '@thp/domain';
import { searchPerformanceSourceContract } from '@thp/testing';
import { BingWebmaster } from '../src/seo/bing-webmaster.ts';

// Recorded shapes: Bing Webmaster Tools' JSON API (GetRankAndTrafficStats, GetQueryStats,
// GetPageStats). Rows sit under "d", dates are Microsoft JSON dates at midnight Pacific time,
// and searches and pages come in weekly rows. Nothing calls Bing.

const server = setupServer();
beforeAll(() => {
  server.listen();
});
afterEach(() => {
  server.resetHandlers();
});
afterAll(() => {
  server.close();
});

const api = 'https://ssl.bing.com/webmaster/api.svc/json';
const site = 'https://teacherhubpro.com/';
const windows = seoWindows('2026-12-04' as LocalDate);
// Midnight Pacific (UTC-8 in winter) on a day, as Bing writes it.
const msDate = (day: string) => `/Date(${String(Date.parse(`${day}T08:00:00Z`))})/`;

const traffic = [
  { day: '2026-10-06', clicks: 50, impressions: 500 }, // before both windows
  { day: '2026-10-07', clicks: 1, impressions: 20 }, // previous window
  { day: '2026-11-03', clicks: 2, impressions: 30 }, // previous window
  { day: '2026-11-04', clicks: 3, impressions: 40 }, // current window
  { day: '2026-12-01', clicks: 4, impressions: 50 }, // current window
  { day: '2026-12-02', clicks: 9, impressions: 90 }, // not settled yet
].map((row) => ({
  __type: 'RankAndTrafficStats:#Microsoft.Bing.Webmaster.Api',
  Clicks: row.clicks,
  Date: msDate(row.day),
  Impressions: row.impressions,
}));

const weekly = (
  type: string,
  rows: { day: string; key: string; clicks: number; impressions: number }[],
) =>
  rows.map((row) => ({
    __type: `${type}:#Microsoft.Bing.Webmaster.Api`,
    AvgClickPosition: 12,
    AvgImpressionPosition: 47,
    Clicks: row.clicks,
    Date: msDate(row.day),
    Impressions: row.impressions,
    Query: row.key,
  }));

const queries = weekly('QueryStats', [
  { day: '2026-11-07', key: 'lesson planner', clicks: 2, impressions: 30 },
  { day: '2026-11-14', key: 'lesson planner', clicks: 1, impressions: 20 },
  { day: '2026-11-14', key: 'teacherhubpro', clicks: 5, impressions: 9 },
  { day: '2026-10-10', key: 'old search', clicks: 40, impressions: 99 },
]);
const pages = weekly('PageStats', [
  { day: '2026-11-07', key: 'https://teacherhubpro.com/en', clicks: 6, impressions: 70 },
]);

const bing = (key = 'key-1') => {
  server.use(
    http.get(`${api}/:method`, ({ params, request }) => {
      const url = new URL(request.url);
      if (url.searchParams.get('apikey') !== 'key-1') {
        return HttpResponse.json(
          { ErrorCode: 3, Message: 'ERROR!!! InvalidApiKey' },
          { status: 400 },
        );
      }
      expect(url.searchParams.get('siteUrl')).toBe(site);
      const replies: Record<string, unknown[]> = {
        GetRankAndTrafficStats: traffic,
        GetQueryStats: queries,
        GetPageStats: pages,
      };
      return HttpResponse.json({ d: replies[String(params.method)] ?? [] });
    }),
  );
  return new BingWebmaster({ apiKey: key, siteUrl: site });
};

describe('BingWebmaster', () => {
  searchPerformanceSourceContract(
    'BingWebmaster',
    () => bing(),
    () => bing('wrong-key'),
  );

  it('adds up the days and weeks inside each window, without positions', async () => {
    expect(await bing().performance(windows)).toEqual({
      ok: true,
      value: {
        current: { clicks: 7, impressions: 90, position: null },
        previous: { clicks: 3, impressions: 50, position: null },
        queries: [
          { key: 'teacherhubpro', clicks: 5, impressions: 9, position: null },
          { key: 'lesson planner', clicks: 3, impressions: 50, position: null },
        ],
        pages: [
          { key: 'https://teacherhubpro.com/en', clicks: 6, impressions: 70, position: null },
        ],
      },
    });
  });

  it('says the site is not in the account when Bing refuses it', async () => {
    server.use(
      http.get(`${api}/:method`, () =>
        HttpResponse.json({ ErrorCode: 7, Message: 'ERROR!!! InvalidUrl' }, { status: 400 }),
      ),
    );
    expect(
      await new BingWebmaster({ apiKey: 'key-1', siteUrl: site }).performance(windows),
    ).toEqual({
      ok: false,
      error: 'not_found',
    });
  });

  it('says the service did not answer on a server error, a broken connection or an odd reply', async () => {
    const source = new BingWebmaster({ apiKey: 'key-1', siteUrl: site });
    server.use(http.get(`${api}/:method`, () => new HttpResponse(null, { status: 500 })));
    expect(await source.performance(windows)).toEqual({ ok: false, error: 'unavailable' });
    server.use(http.get(`${api}/:method`, () => HttpResponse.error()));
    expect(await source.performance(windows)).toEqual({ ok: false, error: 'unavailable' });
    server.use(http.get(`${api}/:method`, () => HttpResponse.json({ d: [{ Date: 'soon' }] })));
    expect(await source.performance(windows)).toEqual({ ok: false, error: 'unavailable' });
  });
});
