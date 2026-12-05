import { z } from 'zod';
import {
  err,
  localDateIn,
  maxSeoRows,
  ok,
  topRowsIn,
  totalsIn,
  type DatedSearchRow,
  type Result,
  type SearchPerformance,
  type SeoSourceError,
  type SeoWindows,
} from '@thp/domain';
import type { SearchPerformanceSource } from '@thp/ports';

// Bing Webmaster Tools' JSON API, with the API key from Settings → API access. Read-only.
// Daily clicks and impressions come from GetRankAndTrafficStats; searches and pages come in
// weekly rows. Bing's average positions are left out until they are checked against Bing's own
// screens (their scale is not documented), so the SEO page and the brief never show a wrong one.

const api = 'https://ssl.bing.com/webmaster/api.svc/json';
const timeoutMs = 20_000;
/** Bing dates its rows at midnight Pacific time. */
const bingTimeZone = 'America/Los_Angeles';

export interface BingWebmasterConfig {
  readonly apiKey: string;
  /** The site as added in Bing Webmaster Tools, e.g. `https://teacherhubpro.com/`. */
  readonly siteUrl: string;
}

class SourceFailure extends Error {
  constructor(readonly code: SeoSourceError) {
    super(code);
  }
}

const msDate = z
  .string()
  .regex(/^\/Date\((-?\d+)(?:[+-]\d{4})?\)\/$/u)
  .transform((text) => localDateIn(new Date(Number(/-?\d+/u.exec(text)?.[0])), bingTimeZone));
const reply = z.object({
  d: z.array(
    z.object({
      Date: msDate,
      Clicks: z.number(),
      Impressions: z.number(),
      Query: z.string().optional(),
    }),
  ),
});

/** Bing answers 400 with a message naming the problem: the key, or a site not in the account. */
const errorFrom = (status: number, body: string): SeoSourceError => {
  if (status === 401 || status === 403 || /apikey|notauthorized/iu.test(body)) {
    return 'unauthorized';
  }
  return status >= 400 && status < 500 ? 'not_found' : 'unavailable';
};

export class BingWebmaster implements SearchPerformanceSource {
  readonly source = 'bing';
  readonly sample = false;

  constructor(private readonly config: BingWebmasterConfig) {}

  async performance(windows: SeoWindows): Promise<Result<SearchPerformance, SeoSourceError>> {
    try {
      const [traffic, queries, pages] = await Promise.all([
        this.rows('GetRankAndTrafficStats'),
        this.rows('GetQueryStats'),
        this.rows('GetPageStats'),
      ]);
      return ok({
        current: totalsIn(traffic, windows.current),
        previous: totalsIn(traffic, windows.previous),
        queries: topRowsIn(queries, windows.current, maxSeoRows),
        pages: topRowsIn(pages, windows.current, maxSeoRows),
      });
    } catch (error) {
      if (error instanceof SourceFailure) return err(error.code);
      throw error;
    }
  }

  private async rows(method: string): Promise<DatedSearchRow[]> {
    const url = new URL(`${api}/${method}`);
    url.searchParams.set('siteUrl', this.config.siteUrl);
    url.searchParams.set('apikey', this.config.apiKey);
    let response: Response;
    try {
      response = await fetch(url, { signal: AbortSignal.timeout(timeoutMs) });
    } catch {
      throw new SourceFailure('unavailable');
    }
    if (!response.ok) {
      throw new SourceFailure(errorFrom(response.status, await response.text().catch(() => '')));
    }
    const parsed = reply.safeParse(await response.json().catch(() => null));
    if (!parsed.success) throw new SourceFailure('unavailable');
    return parsed.data.d.map((row) => ({
      date: row.Date,
      key: row.Query ?? '',
      clicks: row.Clicks,
      impressions: row.Impressions,
    }));
  }
}
