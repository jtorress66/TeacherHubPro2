import type {
  BlogPostId,
  ChatFacts,
  Language,
  LocalDate,
  PageRead,
  PageSpeedScores,
  Result,
  SearchPerformance,
  SeoReport,
  SeoSource,
  SeoSourceError,
  SeoWindows,
  SiteAudit,
  SitemapError,
  SnippetCandidate,
  SnippetFix,
  SnippetHold,
} from '@thp/domain';
import type { DraftError } from '../ai/lesson-plan-drafter.ts';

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

/** Reads the public website: the pages in its sitemap, and what one page tells search engines. */
export interface SiteReader {
  /** True for the stand-in that makes up pages for local runs and tests. */
  readonly sample: boolean;
  /** The site's address, e.g. `https://teacherhubpro.com`. */
  readonly siteUrl: string;
  /** Every page address in the sitemap, in its order. */
  pageUrls(): Promise<Result<readonly string[], SitemapError>>;
  readPage(url: string): Promise<PageRead>;
}

/** Google's PageSpeed Insights: how fast one page loads on a phone. */
export interface PageSpeedSource {
  /** True for the stand-in that makes up numbers for local runs and tests. */
  readonly sample: boolean;
  check(url: string): Promise<Result<PageSpeedScores, SeoSourceError>>;
}

/** The weekly site audits, one per day at most. */
export interface SiteAuditRepository {
  /** Keeps the audit, replacing one from the same day. */
  save(audit: SiteAudit): Promise<void>;
  /** The newest audit, or null when none was ever run. */
  latest(): Promise<SiteAudit | null>;
}

/** The SEO agent's drafts, and the audit each weekly run drafted for. */
export interface SnippetFixRepository {
  /** Keeps the drafts, replacing ones with the same id. */
  saveAll(fixes: readonly SnippetFix[]): Promise<void>;
  findById(id: string): Promise<SnippetFix | null>;
  /** Drafts waiting for a decision, oldest first. */
  listPending(): Promise<readonly SnippetFix[]>;
  /** Post versions with a draft waiting, or decided on at or after `since`. */
  holds(since: Date): Promise<readonly SnippetHold[]>;
  /** The day of the audit the last weekly run drafted for, or null before the first run. */
  lastRunAuditDay(): Promise<LocalDate | null>;
  markRun(auditDay: LocalDate): Promise<void>;
}

/** One drafted title and description, for a post version the writer was given. */
export interface SnippetDraft {
  readonly postId: BlogPostId;
  readonly locale: Language;
  readonly title: string;
  readonly description: string;
  readonly why: string;
}

/**
 * Drafts better search titles and descriptions for the post versions given, each in its own
 * language, saying only what the post says. Drafts that do not fit are left out.
 */
export interface SnippetWriter {
  write(request: {
    readonly candidates: readonly SnippetCandidate[];
    readonly facts: ChatFacts;
  }): Promise<Result<readonly SnippetDraft[], DraftError>>;
}
