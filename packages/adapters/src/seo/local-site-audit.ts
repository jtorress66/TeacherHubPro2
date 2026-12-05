import {
  err,
  ok,
  type PageFacts,
  type PageRead,
  type PageSpeedScores,
  type Result,
  type SeoSourceError,
  type SitemapError,
} from '@thp/domain';
import type { PageSpeedSource, SiteReader } from '@thp/ports';

// Stand-ins for the site audit: a made-up website with a few typical problems and made-up speed
// numbers, for local work, tests and the demo (marked as sample, so every screen labels them),
// and a PageSpeed check whose key was never set.

const goodPage = (site: string, path: string, lang: string): PageFacts => ({
  url: `${site}${path}`,
  status: 200,
  redirected: false,
  title: `TeacherHubPro sample page ${path} for teachers and schools`,
  description: `A sample page (${path}) with a description long enough for search results to show it in full.`,
  h1Count: 1,
  canonical: `${site}${path}`,
  noindex: false,
  lang,
  imagesWithoutAlt: 0,
  words: 650,
});

const samplePages = (site: string): PageFacts[] => [
  goodPage(site, '/en', 'en'),
  goodPage(site, '/es', 'es'),
  { ...goodPage(site, '/en/demo', 'en'), description: 'See it in two minutes.', words: 120 },
  {
    ...goodPage(site, '/es/demo', 'es'),
    description: 'Míralo en dos minutos.',
    h1Count: 0,
    words: 120,
  },
  { ...goodPage(site, '/en/old-page', 'en'), status: 404 },
];

/** A made-up website: the same pages and problems every time. */
export class SampleSiteReader implements SiteReader {
  readonly sample = true;
  readonly siteUrl: string;

  constructor(siteUrl: string) {
    this.siteUrl = siteUrl.replace(/\/+$/u, '');
  }

  pageUrls(): Promise<Result<readonly string[], SitemapError>> {
    return Promise.resolve(ok(samplePages(this.siteUrl).map((page) => page.url)));
  }

  readPage(url: string): Promise<PageRead> {
    const page = samplePages(this.siteUrl).find((p) => p.url === url);
    return Promise.resolve(
      page === undefined ? { ok: false, error: 'unreachable', url } : { ok: true, value: page },
    );
  }
}

/** Made-up speed numbers, the same for a page every time. */
export class SamplePageSpeed implements PageSpeedSource {
  readonly sample = true;

  constructor(private readonly options: { readonly refuse?: boolean } = {}) {}

  check(url: string): Promise<Result<PageSpeedScores, SeoSourceError>> {
    if (this.options.refuse === true) return Promise.resolve(err('unauthorized'));
    const spread = url.length % 20;
    return Promise.resolve(
      ok({ performance: 72 + spread, seo: 92, lcpMs: 1900 + spread * 90, cls: 0.02 }),
    );
  }
}

/** PageSpeed Insights without a key: the SEO page says "Not connected". */
export class UnconnectedPageSpeed implements PageSpeedSource {
  readonly sample = false;

  check(): Promise<Result<PageSpeedScores, SeoSourceError>> {
    return Promise.resolve(err('not_connected'));
  }
}
