import {
  err,
  ok,
  type LocalDate,
  type PageFacts,
  type PageRead,
  type PageSpeedScores,
  type Result,
  type SearchPerformance,
  type SeoReport,
  type SeoSource,
  type SeoSourceError,
  type SeoWindows,
  type SiteAudit,
  type SitemapError,
  type SnippetFix,
} from '@thp/domain';
import type {
  PageSpeedSource,
  SearchPerformanceSource,
  SeoReportRepository,
  SiteAuditRepository,
  SiteReader,
  SnippetFixRepository,
} from '@thp/ports';

export class InMemorySeoReportRepository implements SeoReportRepository {
  private readonly reports = new Map<string, SeoReport>();

  save(report: SeoReport) {
    this.reports.set(`${report.source} ${report.day}`, report);
    return Promise.resolve();
  }

  latest(source: SeoSource) {
    const newest = [...this.reports.values()]
      .filter((report) => report.source === source)
      .sort((a, b) => b.day.localeCompare(a.day))[0];
    return Promise.resolve(newest ?? null);
  }
}

/** Search numbers with any fields replaced. */
export const aSearchPerformance = (
  overrides: Partial<SearchPerformance> = {},
): SearchPerformance => ({
  current: { clicks: 120, impressions: 4000, position: 14.2 },
  previous: { clicks: 100, impressions: 5000, position: 15.1 },
  queries: [
    { key: 'teacherhubpro', clicks: 60, impressions: 300, position: 1.2 },
    { key: 'plan de clases', clicks: 2, impressions: 900, position: 9.4 },
  ],
  pages: [{ key: 'https://teacherhubpro.com/en', clicks: 70, impressions: 2000, position: 6.1 }],
  ...overrides,
});

/** A report collected on a day, with any fields replaced. */
export const anSeoReport = (overrides: Partial<SeoReport> = {}): SeoReport => ({
  source: 'google',
  day: '2026-12-04' as LocalDate,
  fetchedAt: new Date('2026-12-04T10:00:00Z'),
  sample: false,
  result: { ok: true, value: aSearchPerformance() },
  ...overrides,
});

/** Answers with a fixed result and remembers the windows it was asked for. */
export class FixedSearchSource implements SearchPerformanceSource {
  readonly asked: SeoWindows[] = [];
  constructor(
    readonly source: SeoSource,
    public answer: Result<SearchPerformance, SeoSourceError> = {
      ok: true,
      value: aSearchPerformance(),
    },
    readonly sample = false,
  ) {}

  performance(windows: SeoWindows) {
    this.asked.push(windows);
    return Promise.resolve(this.answer);
  }
}

export class InMemorySiteAuditRepository implements SiteAuditRepository {
  private readonly audits = new Map<string, SiteAudit>();

  save(audit: SiteAudit) {
    this.audits.set(audit.day, audit);
    return Promise.resolve();
  }

  latest() {
    const newest = [...this.audits.values()].sort((a, b) => b.day.localeCompare(a.day))[0];
    return Promise.resolve(newest ?? null);
  }
}

/** A page with a good title, description, heading and text, with any fields replaced. */
export const somePageFacts = (overrides: Partial<PageFacts> = {}): PageFacts => {
  const url = overrides.url ?? 'https://teacherhubpro.com/en/pricing';
  return {
    url,
    status: 200,
    redirected: false,
    title: 'Pricing for teachers, schools and families | TeacherHubPro',
    description: `Plans for one teacher, a whole school or a homeschool family (${url}).`,
    h1Count: 1,
    canonical: url,
    noindex: false,
    lang: 'en',
    imagesWithoutAlt: 0,
    words: 650,
    ...overrides,
  };
};

/** A week's audit, with any fields replaced. */
export const aSiteAudit = (overrides: Partial<SiteAudit> = {}): SiteAudit => ({
  day: '2026-12-01' as LocalDate,
  fetchedAt: new Date('2026-12-01T09:30:00Z'),
  sample: false,
  pages: {
    ok: true,
    value: {
      checked: 3,
      issues: [{ issue: 'short_description', urls: ['https://teacherhubpro.com/en/demo'] }],
    },
  },
  speed: {
    ok: true,
    value: [
      {
        url: 'https://teacherhubpro.com/en',
        scores: { performance: 92, seo: 100, lcpMs: 1800, cls: 0.02 },
      },
    ],
  },
  ...overrides,
});

/** A website made of the given pages; its sitemap lists them in order. */
export class FixedSiteReader implements SiteReader {
  readonly siteUrl = 'https://teacherhubpro.com';
  readonly read: string[] = [];

  constructor(
    private readonly pages: readonly PageRead[],
    private readonly options: { readonly sitemapFails?: boolean; readonly sample?: boolean } = {},
  ) {}

  get sample() {
    return this.options.sample === true;
  }

  pageUrls(): Promise<Result<readonly string[], SitemapError>> {
    if (this.options.sitemapFails === true) return Promise.resolve(err('unavailable'));
    return Promise.resolve(ok(this.pages.map((page) => (page.ok ? page.value.url : page.url))));
  }

  readPage(url: string): Promise<PageRead> {
    this.read.push(url);
    const page = this.pages.find((p) => (p.ok ? p.value.url : p.url) === url);
    return Promise.resolve(page ?? { ok: false, error: 'unreachable', url });
  }
}

/** Answers every page with the same scores (or failure), and remembers the pages asked about. */
export class FixedPageSpeed implements PageSpeedSource {
  readonly asked: string[] = [];

  constructor(
    public answer: Result<PageSpeedScores, SeoSourceError> = ok({
      performance: 90,
      seo: 100,
      lcpMs: 2000,
      cls: 0.01,
    }),
    readonly sample = false,
  ) {}

  check(url: string) {
    this.asked.push(url);
    return Promise.resolve(this.answer);
  }
}

export class InMemorySnippetFixRepository implements SnippetFixRepository {
  private readonly fixes = new Map<string, SnippetFix>();
  private lastDay: LocalDate | null = null;

  saveAll(fixes: readonly SnippetFix[]) {
    for (const fix of fixes) this.fixes.set(fix.id, fix);
    return Promise.resolve();
  }

  findById(id: string) {
    return Promise.resolve(this.fixes.get(id) ?? null);
  }

  listPending() {
    return Promise.resolve(
      [...this.fixes.values()]
        .filter((f) => f.status === 'pending')
        .sort((a, b) => a.createdAt.getTime() - b.createdAt.getTime() || a.id.localeCompare(b.id)),
    );
  }

  holds(since: Date) {
    return Promise.resolve(
      [...this.fixes.values()]
        .filter((f) => f.status === 'pending' || (f.decidedAt !== null && f.decidedAt >= since))
        .map((f) => ({ postId: f.postId, locale: f.locale })),
    );
  }

  lastRunAuditDay() {
    return Promise.resolve(this.lastDay);
  }

  markRun(auditDay: LocalDate) {
    this.lastDay = auditDay;
    return Promise.resolve();
  }
}

/** A drafted fix waiting for a decision, with any fields replaced. */
export const aSnippetFix = (overrides: Partial<SnippetFix> = {}): SnippetFix => ({
  id: 'fix-1',
  postId: 'post-1' as SnippetFix['postId'],
  locale: 'en',
  path: '/en/blog/plan-a-week',
  currentTitle: 'Planning',
  currentDescription: 'How to plan.',
  title: 'How to plan a week of lessons around one clear goal',
  description:
    'Pick one goal for the week and plan each day around it, with a simple routine you can use on Monday.',
  why: 'Names what teachers search for.',
  reasons: ['title_short', 'description_short'],
  status: 'pending',
  createdAt: new Date('2026-12-01T10:00:00Z'),
  decidedAt: null,
  ...overrides,
});
