import { z } from 'zod';
import { err, ok, type PageSpeedScores, type Result, type SeoSourceError } from '@thp/domain';
import type { PageSpeedSource } from '@thp/ports';

// Google's PageSpeed Insights API (free), with an API key from Google Cloud that is allowed to
// call it. It runs Lighthouse on the page as a phone would load it.

const api = 'https://www.googleapis.com/pagespeedonline/v5/runPagespeed';
/** Lighthouse loads the whole page, which can take most of a minute. */
const timeoutMs = 90_000;

export interface GooglePageSpeedConfig {
  readonly apiKey: string;
}

const score = z.object({ score: z.number().min(0).max(1) });
const value = z.object({ numericValue: z.number().min(0) });
const reply = z.object({
  lighthouseResult: z.object({
    categories: z.object({ performance: score, seo: score }),
    audits: z.object({
      'largest-contentful-paint': value,
      'cumulative-layout-shift': value,
    }),
  }),
});

/** A refused key and an API not turned on both need the owner; the rest is Google's side. */
const errorFrom = (status: number, body: string): SeoSourceError =>
  status === 401 || status === 403 || /api key|api_key|permission_denied/iu.test(body)
    ? 'unauthorized'
    : 'unavailable';

export class GooglePageSpeed implements PageSpeedSource {
  readonly sample = false;

  constructor(private readonly config: GooglePageSpeedConfig) {}

  async check(url: string): Promise<Result<PageSpeedScores, SeoSourceError>> {
    const request = new URL(api);
    request.searchParams.set('url', url);
    request.searchParams.set('strategy', 'mobile');
    request.searchParams.append('category', 'PERFORMANCE');
    request.searchParams.append('category', 'SEO');
    request.searchParams.set('key', this.config.apiKey);
    let response: Response;
    try {
      response = await fetch(request, { signal: AbortSignal.timeout(timeoutMs) });
    } catch {
      return err('unavailable');
    }
    if (!response.ok) {
      return err(errorFrom(response.status, await response.text().catch(() => '')));
    }
    const parsed = reply.safeParse(await response.json().catch(() => null));
    if (!parsed.success) return err('unavailable');
    const { categories, audits } = parsed.data.lighthouseResult;
    return ok({
      performance: Math.round(categories.performance.score * 100),
      seo: Math.round(categories.seo.score * 100),
      lcpMs: Math.round(audits['largest-contentful-paint'].numericValue),
      cls: Math.round(audits['cumulative-layout-shift'].numericValue * 1000) / 1000,
    });
  }
}
