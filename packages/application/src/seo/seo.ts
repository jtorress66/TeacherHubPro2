import {
  briefSeo,
  localDateIn,
  ok,
  seoCollectIsDue,
  seoJobKinds,
  seoSources,
  seoWindows,
  siteAuditJobKind,
  businessTimeZone,
  type BriefSeoSource,
  type JobFailure,
  type Result,
  type SearchPerformance,
  type SeoReport,
  type SeoSource,
  type SeoSourceError,
  type SeoWindows,
  type SiteAudit,
  type User,
} from '@thp/domain';
import type {
  Clock,
  JobQueue,
  SearchPerformanceSource,
  SeoReportRepository,
  SiteAuditRepository,
} from '@thp/ports';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import type { UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';

// SEO data: each morning the worker asks every search engine connected for the site's numbers
// and keeps them for the SEO page and the morning brief. No AI and nothing about people.

export type SeoCollectRun = 'not_due' | 'collected' | 'failed';
export type SeoCollectRuns = Readonly<Partial<Record<SeoSource, SeoCollectRun>>>;

interface CollectDeps {
  readonly clock: Clock;
  readonly seoReports: SeoReportRepository;
  /** Every search engine set up; a new one is added here, in the composition root. */
  readonly searchSources: readonly SearchPerformanceSource[];
}

/**
 * The worker's once-a-minute check: from 6:00 (Puerto Rico) it collects each source once a day,
 * or again when asked. A source that fails or throws is kept as failed until tomorrow or the
 * Refresh button, and never stops the others.
 */
export class CollectSeoData {
  constructor(private readonly deps: CollectDeps) {}

  async execute(input: { readonly force?: boolean } = {}): Promise<SeoCollectRuns> {
    const runs = await Promise.all(
      this.deps.searchSources.map(
        async (source) =>
          [source.source, await this.collect(source, input.force === true)] as const,
      ),
    );
    return Object.fromEntries(runs);
  }

  private async collect(source: SearchPerformanceSource, force: boolean): Promise<SeoCollectRun> {
    const now = this.deps.clock.now();
    if (!force && !seoCollectIsDue(now, await this.deps.seoReports.latest(source.source))) {
      return 'not_due';
    }
    const day = localDateIn(now, businessTimeZone);
    const result = await askSafely(source, seoWindows(day));
    await this.deps.seoReports.save({
      source: source.source,
      day,
      fetchedAt: now,
      sample: source.sample,
      result,
    });
    return result.ok ? 'collected' : 'failed';
  }
}

async function askSafely(
  source: SearchPerformanceSource,
  windows: SeoWindows,
): Promise<Result<SearchPerformance, SeoSourceError>> {
  try {
    return await source.performance(windows);
  } catch {
    // The adapter's own errors are already codes; anything thrown is a service that did not answer.
    return { ok: false, error: 'unavailable' };
  }
}

/** The worker side of the Refresh now button. */
export class SeoCollectHandler implements JobHandler {
  readonly kind = seoJobKinds.collect;

  constructor(private readonly deps: { readonly collect: CollectSeoData }) {}

  async handle(): Promise<Result<SeoCollectRuns, { readonly code: JobFailure }>> {
    return ok(await this.deps.collect.execute({ force: true }));
  }
}

/** "Refresh now": the worker collects every source again within a minute. */
export class RequestSeoRefresh {
  constructor(private readonly deps: { readonly jobs: JobQueue }) {}

  async execute(input: { actor: User }): Promise<Result<'started' | 'running', UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    if ((await this.deps.jobs.countUnfinished(seoJobKinds.collect)) > 0) return ok('running');
    await this.deps.jobs.enqueue({
      schoolId: input.actor.schoolId,
      ownerId: input.actor.id,
      kind: seoJobKinds.collect,
      payload: {},
    });
    return ok('started');
  }
}

export interface SeoSourceView {
  readonly source: SeoSource;
  /** The newest report, or null when none was ever collected. */
  readonly report: SeoReport | null;
  /** The days the report covers, or null without a report. */
  readonly windows: SeoWindows | null;
}

export interface SeoOverview {
  readonly sources: readonly SeoSourceView[];
  /** A Refresh now is waiting or running. */
  readonly refreshing: boolean;
  /** The newest site audit, or null before the first. */
  readonly audit: SiteAudit | null;
  /** An audit is waiting or running. */
  readonly auditing: boolean;
}

/** The SEO page: each source's newest numbers, and the newest site audit. */
export class GetSeoOverview {
  constructor(
    private readonly deps: {
      readonly seoReports: SeoReportRepository;
      readonly siteAudits: SiteAuditRepository;
      readonly jobs: Pick<JobQueue, 'countUnfinished'>;
    },
  ) {}

  async execute(input: { actor: User }): Promise<Result<SeoOverview, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const [sources, unfinished, audit, auditing] = await Promise.all([
      Promise.all(
        seoSources.map(async (source) => {
          const report = await this.deps.seoReports.latest(source);
          return { source, report, windows: report === null ? null : seoWindows(report.day) };
        }),
      ),
      this.deps.jobs.countUnfinished(seoJobKinds.collect),
      this.deps.siteAudits.latest(),
      this.deps.jobs.countUnfinished(siteAuditJobKind),
    ]);
    return ok({ sources, refreshing: unfinished > 0, audit, auditing: auditing > 0 });
  }
}

/** The brief's SEO lines: only numbers collected today, so the AI never reads old ones as new. */
export async function todaysSeo(
  seoReports: SeoReportRepository,
  now: Date,
): Promise<BriefSeoSource[]> {
  const today = localDateIn(now, businessTimeZone);
  const reports = await Promise.all(seoSources.map((source) => seoReports.latest(source)));
  return briefSeo(
    reports.filter((report): report is SeoReport => report !== null && report.day === today),
  );
}
