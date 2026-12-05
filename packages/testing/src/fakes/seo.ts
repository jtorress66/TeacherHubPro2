import {
  type LocalDate,
  type Result,
  type SearchPerformance,
  type SeoReport,
  type SeoSource,
  type SeoSourceError,
  type SeoWindows,
} from '@thp/domain';
import type { SearchPerformanceSource, SeoReportRepository } from '@thp/ports';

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
