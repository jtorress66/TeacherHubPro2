import {
  chatFacts,
  err,
  ok,
  pickSnippetCandidates,
  snippetFixCooldownDays,
  snippetFixEstimateMicros,
  snippetFixJobKind,
  validateBlogTranslation,
  type BlogPost,
  type JobFailure,
  type Result,
  type SnippetFix,
  type User,
} from '@thp/domain';
import type {
  AiCostMeter,
  BlogPostRepository,
  Clock,
  IdGenerator,
  JobQueue,
  SeoReportRepository,
  SiteAuditRepository,
  SnippetFixRepository,
  SnippetWriter,
  UserDirectory,
} from '@thp/ports';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import { budgetLeft, recordSpend, type BudgetDeps } from '../business/budget.ts';
import { fail, type UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';

// The SEO agent: after each weekly site audit (or on "Suggest fixes now"), the assistant drafts
// better search titles and descriptions for blog posts and free resources that need them. Each
// draft waits for a super admin to use or dismiss it; nothing on the site changes on its own.

const feature = 'seo';
const dayMs = 24 * 60 * 60 * 1000;

interface HandlerDeps extends BudgetDeps {
  readonly meter: AiCostMeter;
  readonly ids: IdGenerator;
  readonly blogPosts: BlogPostRepository;
  readonly siteAudits: SiteAuditRepository;
  readonly seoReports: SeoReportRepository;
  readonly snippetFixes: SnippetFixRepository;
  readonly snippetWriter: SnippetWriter;
}

/** The worker side: picks the posts, asks the writer within the budget, keeps the drafts. */
export class SnippetFixesHandler implements JobHandler {
  readonly kind = snippetFixJobKind;

  constructor(private readonly deps: HandlerDeps) {}

  async handle(): Promise<Result<{ readonly drafted: number }, { readonly code: JobFailure }>> {
    const { deps } = this;
    const now = deps.clock.now();
    const [posts, audit, google, holds] = await Promise.all([
      deps.blogPosts.listAll(),
      deps.siteAudits.latest(),
      deps.seoReports.latest('google'),
      deps.snippetFixes.holds(new Date(now.getTime() - snippetFixCooldownDays * dayMs)),
    ]);
    const candidates = pickSnippetCandidates({
      posts,
      auditIssues: audit?.pages.ok === true ? audit.pages.value.issues : [],
      googlePages: google?.result.ok === true ? google.result.value.pages : [],
      holds,
    });
    if (candidates.length === 0) return ok({ drafted: 0 });
    if ((await budgetLeft(deps)) < snippetFixEstimateMicros) return err({ code: 'over_budget' });
    deps.meter.start();
    try {
      const drafts = await deps.snippetWriter.write({ candidates, facts: chatFacts() });
      if (!drafts.ok) return drafts;
      const byVersion = new Map(candidates.map((c) => [`${c.postId}/${c.locale}`, c]));
      const fixes = drafts.value.flatMap((draft): SnippetFix[] => {
        const candidate = byVersion.get(`${draft.postId}/${draft.locale}`);
        if (candidate === undefined) return [];
        return [
          {
            id: deps.ids.next(),
            postId: candidate.postId,
            locale: candidate.locale,
            path: candidate.path,
            currentTitle: candidate.title,
            currentDescription: candidate.description,
            title: draft.title,
            description: draft.description,
            why: draft.why,
            reasons: candidate.reasons,
            status: 'pending',
            createdAt: now,
            decidedAt: null,
          },
        ];
      });
      await deps.snippetFixes.saveAll(fixes);
      return ok({ drafted: fixes.length });
    } finally {
      await recordSpend(deps, feature, deps.meter.spentMicros());
    }
  }
}

/**
 * The worker's once-a-minute check: once a site audit has read the pages, one run drafts for it,
 * owned by a super admin. The run is marked when it starts, so a failure never loops.
 */
export class ScheduleSnippetFixes {
  constructor(
    private readonly deps: {
      readonly jobs: Pick<JobQueue, 'enqueue' | 'countUnfinished'>;
      readonly siteAudits: SiteAuditRepository;
      readonly snippetFixes: SnippetFixRepository;
      readonly userDirectory: Pick<UserDirectory, 'listByRole'>;
    },
  ) {}

  async execute(): Promise<'not_due' | 'running' | 'started' | 'no_owner'> {
    const { deps } = this;
    const audit = await deps.siteAudits.latest();
    if (audit?.pages.ok !== true) return 'not_due';
    if ((await deps.snippetFixes.lastRunAuditDay()) === audit.day) return 'not_due';
    if ((await deps.jobs.countUnfinished(snippetFixJobKind)) > 0) return 'running';
    const [owner] = await deps.userDirectory.listByRole('super_admin');
    if (owner === undefined) return 'no_owner';
    await deps.snippetFixes.markRun(audit.day);
    await deps.jobs.enqueue({
      schoolId: owner.schoolId,
      ownerId: owner.id,
      kind: snippetFixJobKind,
      payload: {},
    });
    return 'started';
  }
}

/** "Suggest fixes now": the worker drafts within a minute, when the budget can pay for it. */
export class RequestSnippetFixes {
  constructor(
    private readonly deps: BudgetDeps & {
      readonly jobs: Pick<JobQueue, 'enqueue' | 'countUnfinished'>;
    },
  ) {}

  async execute(input: { actor: User }): Promise<Result<'started' | 'running', UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    if ((await this.deps.jobs.countUnfinished(snippetFixJobKind)) > 0) return ok('running');
    if ((await budgetLeft(this.deps)) < snippetFixEstimateMicros) return fail('over_budget');
    await this.deps.jobs.enqueue({
      schoolId: input.actor.schoolId,
      ownerId: input.actor.id,
      kind: snippetFixJobKind,
      payload: {},
    });
    return ok('started');
  }
}

export interface SnippetFixList {
  /** Waiting for a decision, oldest first. */
  readonly fixes: readonly SnippetFix[];
  /** A run is drafting now. */
  readonly drafting: boolean;
}

/** The drafts waiting for a decision, and whether a run is drafting; super admins only. */
export class ListSnippetFixes {
  constructor(
    private readonly deps: {
      readonly snippetFixes: SnippetFixRepository;
      readonly jobs: Pick<JobQueue, 'countUnfinished'>;
    },
  ) {}

  async execute(input: { actor: User }): Promise<Result<SnippetFixList, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const [fixes, running] = await Promise.all([
      this.deps.snippetFixes.listPending(),
      this.deps.jobs.countUnfinished(snippetFixJobKind),
    ]);
    return ok({ fixes, drafting: running > 0 });
  }
}

interface DecideDeps {
  readonly snippetFixes: SnippetFixRepository;
  readonly blogPosts: BlogPostRepository;
  readonly clock: Clock;
}

async function pendingFix(
  deps: DecideDeps,
  actor: User,
  fixId: string,
): Promise<Result<SnippetFix, UseCaseError>> {
  const allowed = requireSuperAdmin(actor);
  if (!allowed.ok) return allowed;
  const fix = await deps.snippetFixes.findById(fixId);
  if (fix?.status !== 'pending') return fail('not_found');
  return ok(fix);
}

/** "Use this": the post version gets the drafted title and description; its address stays. */
export class ApplySnippetFix {
  constructor(private readonly deps: DecideDeps) {}

  async execute(input: { actor: User; fixId: string }): Promise<Result<SnippetFix, UseCaseError>> {
    const fix = await pendingFix(this.deps, input.actor, input.fixId);
    if (!fix.ok) return fix;
    const post = await this.deps.blogPosts.findById(fix.value.postId);
    const current = post?.translations.find((t) => t.locale === fix.value.locale);
    if (post === null || current === undefined) return fail('not_found');
    const text = validateBlogTranslation({
      ...current,
      title: fix.value.title,
      description: fix.value.description,
    });
    if (!text.ok) return text;
    const now = this.deps.clock.now();
    const saved: BlogPost = {
      ...post,
      translations: post.translations.map((t) =>
        t.locale === current.locale ? { ...t, ...text.value, slug: t.slug, updatedAt: now } : t,
      ),
    };
    await this.deps.blogPosts.save(saved);
    const applied: SnippetFix = { ...fix.value, status: 'applied', decidedAt: now };
    await this.deps.snippetFixes.saveAll([applied]);
    return ok(applied);
  }
}

/** "Dismiss": the draft goes away; the post is not touched and is left alone for 30 days. */
export class DismissSnippetFix {
  constructor(private readonly deps: DecideDeps) {}

  async execute(input: { actor: User; fixId: string }): Promise<Result<SnippetFix, UseCaseError>> {
    const fix = await pendingFix(this.deps, input.actor, input.fixId);
    if (!fix.ok) return fix;
    const dismissed: SnippetFix = {
      ...fix.value,
      status: 'dismissed',
      decidedAt: this.deps.clock.now(),
    };
    await this.deps.snippetFixes.saveAll([dismissed]);
    return ok(dismissed);
  }
}
