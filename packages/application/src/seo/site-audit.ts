import {
  auditSite,
  businessTimeZone,
  err,
  localDateIn,
  maxAuditPages,
  ok,
  siteAuditIsDue,
  siteAuditJobKind,
  speedCheckUrls,
  type JobFailure,
  type PageRead,
  type PageSpeedRow,
  type PageSpeedScores,
  type Result,
  type SeoSourceError,
  type SiteAudit,
  type SitePagesAudit,
  type SitemapError,
  type User,
} from '@thp/domain';
import type {
  Clock,
  JobQueue,
  PageSpeedSource,
  SiteAuditRepository,
  SiteReader,
  UserDirectory,
} from '@thp/ports';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import type { UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';

// The weekly site audit: the worker reads every page in the sitemap and checks what search
// engines look at, and asks PageSpeed Insights how fast the main pages load on a phone. No AI
// and nothing about people; only the public website.

/** Pages read at the same time, so the site never sees a burst. */
const readAtOnce = 4;

interface RunDeps {
  readonly clock: Clock;
  readonly siteAudits: SiteAuditRepository;
  readonly siteReader: SiteReader;
  readonly pageSpeed: PageSpeedSource;
}

/** Calls `fn` for every item, a few at a time, keeping the order. */
async function inBatches<T, R>(
  items: readonly T[],
  size: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results: R[] = [];
  for (let start = 0; start < items.length; start += size) {
    results.push(...(await Promise.all(items.slice(start, start + size).map(fn))));
  }
  return results;
}

/** Runs one audit and keeps it, whatever fails: every failure is kept as its reason. */
export class RunSiteAudit {
  constructor(private readonly deps: RunDeps) {}

  async execute(): Promise<SiteAudit> {
    const now = this.deps.clock.now();
    const [pages, speed] = await Promise.all([this.pages(), this.speed()]);
    const audit: SiteAudit = {
      day: localDateIn(now, businessTimeZone),
      fetchedAt: now,
      sample: this.deps.siteReader.sample || this.deps.pageSpeed.sample,
      pages,
      speed,
    };
    await this.deps.siteAudits.save(audit);
    return audit;
  }

  private async pages(): Promise<Result<SitePagesAudit, SitemapError>> {
    const { siteReader } = this.deps;
    let urls: Result<readonly string[], SitemapError>;
    try {
      urls = await siteReader.pageUrls();
    } catch {
      return err('unavailable');
    }
    if (!urls.ok) return urls;
    const reads = await inBatches(
      urls.value.slice(0, maxAuditPages),
      readAtOnce,
      async (url): Promise<PageRead> => {
        try {
          return await siteReader.readPage(url);
        } catch {
          return { ok: false, error: 'unreachable', url };
        }
      },
    );
    return ok(auditSite(reads));
  }

  private async speed(): Promise<Result<readonly PageSpeedRow[], SeoSourceError>> {
    const checks = await Promise.all(
      speedCheckUrls(this.deps.siteReader.siteUrl).map(async (url) => ({
        url,
        result: await this.check(url),
      })),
    );
    const failure = checks.find((check) => !check.result.ok)?.result;
    if (checks.every((check) => !check.result.ok) && failure !== undefined && !failure.ok) {
      return err(failure.error);
    }
    return ok(checks.map(({ url, result }) => ({ url, scores: result.ok ? result.value : null })));
  }

  private async check(url: string): Promise<Result<PageSpeedScores, SeoSourceError>> {
    try {
      return await this.deps.pageSpeed.check(url);
    } catch {
      return err('unavailable');
    }
  }
}

/** The worker side of the audit: the weekly run and the Run audit now button. */
export class SiteAuditHandler implements JobHandler {
  readonly kind = siteAuditJobKind;

  constructor(private readonly deps: { readonly run: RunSiteAudit }) {}

  async handle(): Promise<
    Result<{ readonly checked: number; readonly issues: number }, { readonly code: JobFailure }>
  > {
    const audit = await this.deps.run.execute();
    return ok({
      checked: audit.pages.ok ? audit.pages.value.checked : 0,
      issues: audit.pages.ok ? audit.pages.value.issues.length : 0,
    });
  }
}

interface QueueDeps {
  readonly jobs: Pick<JobQueue, 'enqueue' | 'countUnfinished'>;
}

/**
 * The worker's once-a-minute check: from 5:00 (Puerto Rico), a week after the last audit, it
 * starts the audit as a job (reading a few hundred pages takes minutes), owned by a super admin.
 */
export class ScheduleSiteAudit {
  constructor(
    private readonly deps: QueueDeps & {
      readonly clock: Clock;
      readonly siteAudits: SiteAuditRepository;
      readonly userDirectory: Pick<UserDirectory, 'listByRole'>;
    },
  ) {}

  async execute(): Promise<'not_due' | 'running' | 'started' | 'no_owner'> {
    const { deps } = this;
    if (!siteAuditIsDue(deps.clock.now(), await deps.siteAudits.latest())) return 'not_due';
    if ((await deps.jobs.countUnfinished(siteAuditJobKind)) > 0) return 'running';
    const [owner] = await deps.userDirectory.listByRole('super_admin');
    if (owner === undefined) return 'no_owner';
    await deps.jobs.enqueue({
      schoolId: owner.schoolId,
      ownerId: owner.id,
      kind: siteAuditJobKind,
      payload: {},
    });
    return 'started';
  }
}

/** "Run audit now": the worker starts the audit within a minute. */
export class RequestSiteAudit {
  constructor(private readonly deps: QueueDeps) {}

  async execute(input: { actor: User }): Promise<Result<'started' | 'running', UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    if ((await this.deps.jobs.countUnfinished(siteAuditJobKind)) > 0) return ok('running');
    await this.deps.jobs.enqueue({
      schoolId: input.actor.schoolId,
      ownerId: input.actor.id,
      kind: siteAuditJobKind,
      payload: {},
    });
    return ok('started');
  }
}
