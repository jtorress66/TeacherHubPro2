import type {
  Result,
  SearchPerformance,
  SeoReport,
  SeoSource,
  SeoSourceError,
  SeoWindows,
} from '@thp/domain';

/** A search engine's numbers for the site; each engine is one adapter (Google, Bing). */
export interface SearchPerformanceSource {
  readonly source: SeoSource;
  /** True for the stand-in that makes up numbers for local runs and tests. */
  readonly sample: boolean;
  performance(windows: SeoWindows): Promise<Result<SearchPerformance, SeoSourceError>>;
}

/** The SEO numbers collected each day, one report per source and day. */
export interface SeoReportRepository {
  /** Keeps the report, replacing that source's report for the same day. */
  save(report: SeoReport): Promise<void>;
  /** The source's newest report, or null when none was ever collected. */
  latest(source: SeoSource): Promise<SeoReport | null>;
}
