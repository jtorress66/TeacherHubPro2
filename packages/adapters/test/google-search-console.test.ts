import { exportPKCS8, generateKeyPair, jwtVerify } from 'jose';
import { http, HttpResponse } from 'msw';
import { setupServer } from 'msw/node';
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';
import { seoWindows, type LocalDate } from '@thp/domain';
import { FixedClock, searchPerformanceSourceContract } from '@thp/testing';
import { GoogleSearchConsole } from '../src/seo/google-search-console.ts';

// Recorded shapes: Google's OAuth 2 token endpoint (service account JWT grant) and the Search
// Console API's searchAnalytics.query, as documented at
// developers.google.com/webmaster-tools/v1/searchanalytics/query. Nothing calls Google.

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

const tokenUrl = 'https://oauth2.googleapis.com/token';
const site = 'sc-domain:teacherhubpro.com';
const queryUrl = `https://searchconsole.googleapis.com/webmasters/v3/sites/${encodeURIComponent(site)}/searchAnalytics/query`;
const email = 'seo-reader@teacherhubpro.iam.gserviceaccount.com';
const clock = new FixedClock(new Date('2026-12-04T10:00:00Z'));
const windows = seoWindows('2026-12-04' as LocalDate);
const { publicKey, privateKey } = await generateKeyPair('RS256', { extractable: true });
const pem = await exportPKCS8(privateKey);

interface QueryBody {
  readonly startDate: string;
  readonly endDate: string;
  readonly dimensions?: readonly string[];
  readonly rowLimit?: number;
}

const rows = {
  query: [
    { keys: ['teacherhubpro'], clicks: 60, impressions: 300, ctr: 0.2, position: 1.2 },
    { keys: ['plan de clases'], clicks: 2, impressions: 900, ctr: 0.002, position: 9.4 },
  ],
  page: [
    {
      keys: ['https://teacherhubpro.com/en'],
      clicks: 70,
      impressions: 2000,
      ctr: 0.035,
      position: 6.1,
    },
  ],
};

/** A Search Console that checks the token and answers like the real API. */
const searchConsole = (seen: QueryBody[] = []) => [
  http.post(tokenUrl, async ({ request }) => {
    const form = new URLSearchParams(await request.text());
    expect(form.get('grant_type')).toBe('urn:ietf:params:oauth:grant-type:jwt-bearer');
    const { payload } = await jwtVerify(form.get('assertion') ?? '', publicKey, {
      issuer: email,
      audience: tokenUrl,
      currentDate: clock.now(),
    });
    expect(payload.scope).toBe('https://www.googleapis.com/auth/webmasters.readonly');
    return HttpResponse.json({ access_token: 'token-1', expires_in: 3599, token_type: 'Bearer' });
  }),
  http.post(queryUrl, async ({ request }) => {
    expect(request.headers.get('authorization')).toBe('Bearer token-1');
    const body = (await request.json()) as QueryBody;
    seen.push(body);
    const dimension = body.dimensions?.[0];
    if (dimension === 'query' || dimension === 'page') {
      return HttpResponse.json({ rows: rows[dimension], responseAggregationType: 'byProperty' });
    }
    const current = body.startDate === windows.current.from;
    return HttpResponse.json({
      rows: [
        current
          ? { keys: [], clicks: 120, impressions: 4000, ctr: 0.03, position: 14.2 }
          : { keys: [], clicks: 100, impressions: 5000, ctr: 0.02, position: 15.1 },
      ],
      responseAggregationType: 'byProperty',
    });
  }),
];

const google = () =>
  new GoogleSearchConsole({ clientEmail: email, privateKey: pem, siteUrl: site, clock });

describe('GoogleSearchConsole', () => {
  searchPerformanceSourceContract(
    'GoogleSearchConsole',
    () => {
      server.use(...searchConsole());
      return google();
    },
    () => {
      server.use(
        http.post(tokenUrl, () =>
          HttpResponse.json(
            { error: 'invalid_grant', error_description: 'Invalid JWT Signature.' },
            { status: 400 },
          ),
        ),
      );
      return google();
    },
  );

  it('asks for both windows’ totals and the current window’s searches and pages', async () => {
    const seen: QueryBody[] = [];
    server.use(...searchConsole(seen));
    const result = await google().performance(windows);
    expect(result).toEqual({
      ok: true,
      value: {
        current: { clicks: 120, impressions: 4000, position: 14.2 },
        previous: { clicks: 100, impressions: 5000, position: 15.1 },
        queries: [
          { key: 'teacherhubpro', clicks: 60, impressions: 300, position: 1.2 },
          { key: 'plan de clases', clicks: 2, impressions: 900, position: 9.4 },
        ],
        pages: [
          { key: 'https://teacherhubpro.com/en', clicks: 70, impressions: 2000, position: 6.1 },
        ],
      },
    });
    expect(seen).toContainEqual({
      startDate: windows.current.from,
      endDate: windows.current.to,
      dimensions: ['query'],
      rowLimit: 50,
      dataState: 'final',
    });
    expect(seen.filter((body) => body.dimensions === undefined)).toHaveLength(2);
  });

  it('gives zeros and no position for a window without any searches', async () => {
    server.use(...searchConsole());
    server.use(
      http.post(queryUrl, () => HttpResponse.json({ responseAggregationType: 'byProperty' })),
    );
    const result = await google().performance(windows);
    expect(result.ok && result.value.current).toEqual({
      clicks: 0,
      impressions: 0,
      position: null,
    });
    expect(result.ok && result.value.queries).toEqual([]);
  });

  it('says the site is not in the account when Search Console refuses it', async () => {
    server.use(...searchConsole());
    server.use(
      http.post(queryUrl, () =>
        HttpResponse.json(
          {
            error: {
              code: 403,
              message:
                "User does not have sufficient permission for site 'sc-domain:teacherhubpro.com'.",
            },
          },
          { status: 403 },
        ),
      ),
    );
    expect(await google().performance(windows)).toEqual({ ok: false, error: 'not_found' });
  });

  it('says the service did not answer on a server error or a broken connection', async () => {
    server.use(...searchConsole());
    server.use(http.post(queryUrl, () => new HttpResponse(null, { status: 503 })));
    expect(await google().performance(windows)).toEqual({ ok: false, error: 'unavailable' });
    server.use(http.post(queryUrl, () => HttpResponse.error()));
    expect(await google().performance(windows)).toEqual({ ok: false, error: 'unavailable' });
  });

  it('refuses a key that is not a private key, without calling Google', async () => {
    const broken = new GoogleSearchConsole({
      clientEmail: email,
      privateKey: 'not a key',
      siteUrl: site,
      clock,
    });
    expect(await broken.performance(windows)).toEqual({ ok: false, error: 'unauthorized' });
  });
});
