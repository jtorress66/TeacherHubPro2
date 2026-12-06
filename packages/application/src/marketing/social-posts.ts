import {
  chatFacts,
  err,
  ok,
  pickSocialSources,
  socialEstimateMicros,
  socialJobKind,
  socialRunIsDue,
  socialWeekOf,
  type JobFailure,
  type Result,
  type SocialPost,
  type User,
} from '@thp/domain';
import type {
  AiCostMeter,
  BlogPostRepository,
  Clock,
  IdGenerator,
  JobQueue,
  SocialPostRepository,
  SocialWriter,
  UserDirectory,
} from '@thp/ports';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import { budgetLeft, recordSpend, type BudgetDeps } from '../business/budget.ts';
import { fail, type UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';

// Weekly social posts: each Monday the assistant drafts a LinkedIn post and a YouTube community
// post about the week's blog posts, in English and Spanish. The founder copies each one to the
// network and marks it posted, or dismisses it. Nothing is posted on its own.

const feature = 'marketing';
const shownPosts = 40;

interface HandlerDeps extends BudgetDeps {
  readonly meter: AiCostMeter;
  readonly ids: IdGenerator;
  readonly blogPosts: BlogPostRepository;
  readonly socialPosts: SocialPostRepository;
  readonly socialWriter: SocialWriter;
}

/** The worker side: picks the week's posts, asks the writer within the budget, keeps the drafts. */
export class SocialPostsHandler implements JobHandler {
  readonly kind = socialJobKind;

  constructor(private readonly deps: HandlerDeps) {}

  async handle(): Promise<Result<{ readonly drafted: number }, { readonly code: JobFailure }>> {
    const { deps } = this;
    const now = deps.clock.now();
    const [posts, used] = await Promise.all([
      deps.blogPosts.listAll(),
      deps.socialPosts.sharedPostIds(),
    ]);
    const sources = pickSocialSources({ posts, now, used });
    if (sources.length === 0) return ok({ drafted: 0 });
    if ((await budgetLeft(deps)) < socialEstimateMicros) return err({ code: 'over_budget' });
    deps.meter.start();
    try {
      const drafts = await deps.socialWriter.write({ sources, facts: chatFacts() });
      if (!drafts.ok) return drafts;
      const week = socialWeekOf(now);
      const saved = drafts.value.flatMap((draft): SocialPost[] => {
        const source = sources.find((s) => s.postId === draft.postId && s.locale === draft.locale);
        if (source === undefined) return [];
        return [
          {
            id: deps.ids.next(),
            week,
            channel: draft.channel,
            locale: draft.locale,
            postId: draft.postId,
            path: source.path,
            text: draft.text,
            status: 'pending',
            createdAt: now,
            decidedAt: null,
          },
        ];
      });
      await deps.socialPosts.saveAll(saved);
      return ok({ drafted: saved.length });
    } finally {
      await recordSpend(deps, feature, deps.meter.spentMicros());
    }
  }
}

/**
 * The worker's once-a-minute check: from Monday 8:00 (Puerto Rico), one run a week, owned by a
 * super admin. The week is marked when the run starts, so a failure never loops.
 */
export class ScheduleSocialPosts {
  constructor(
    private readonly deps: {
      readonly clock: Clock;
      readonly jobs: Pick<JobQueue, 'enqueue' | 'countUnfinished'>;
      readonly socialPosts: SocialPostRepository;
      readonly userDirectory: Pick<UserDirectory, 'listByRole'>;
    },
  ) {}

  async execute(): Promise<'not_due' | 'running' | 'started' | 'no_owner'> {
    const { deps } = this;
    const now = deps.clock.now();
    if (!socialRunIsDue(now, await deps.socialPosts.lastRunWeek())) return 'not_due';
    if ((await deps.jobs.countUnfinished(socialJobKind)) > 0) return 'running';
    const [owner] = await deps.userDirectory.listByRole('super_admin');
    if (owner === undefined) return 'no_owner';
    await deps.socialPosts.markRun(socialWeekOf(now));
    await deps.jobs.enqueue({
      schoolId: owner.schoolId,
      ownerId: owner.id,
      kind: socialJobKind,
      payload: {},
    });
    return 'started';
  }
}

/** "Draft now": the worker drafts within a minute, when the budget can pay for it. */
export class RequestSocialPosts {
  constructor(
    private readonly deps: BudgetDeps & {
      readonly jobs: Pick<JobQueue, 'enqueue' | 'countUnfinished'>;
    },
  ) {}

  async execute(input: { actor: User }): Promise<Result<'started' | 'running', UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    if ((await this.deps.jobs.countUnfinished(socialJobKind)) > 0) return ok('running');
    if ((await budgetLeft(this.deps)) < socialEstimateMicros) return fail('over_budget');
    await this.deps.jobs.enqueue({
      schoolId: input.actor.schoolId,
      ownerId: input.actor.id,
      kind: socialJobKind,
      payload: {},
    });
    return ok('started');
  }
}

export interface SocialPostList {
  /** Newest week first. */
  readonly posts: readonly SocialPost[];
  /** A run is drafting now. */
  readonly drafting: boolean;
}

/** The recent drafts and whether a run is drafting; super admins only. */
export class ListSocialPosts {
  constructor(
    private readonly deps: {
      readonly socialPosts: SocialPostRepository;
      readonly jobs: Pick<JobQueue, 'countUnfinished'>;
    },
  ) {}

  async execute(input: { actor: User }): Promise<Result<SocialPostList, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const [posts, running] = await Promise.all([
      this.deps.socialPosts.listRecent(shownPosts),
      this.deps.jobs.countUnfinished(socialJobKind),
    ]);
    return ok({ posts, drafting: running > 0 });
  }
}

/** "Mark as posted" or "Dismiss" on a waiting draft. */
export class DecideSocialPost {
  constructor(
    private readonly deps: { readonly socialPosts: SocialPostRepository; readonly clock: Clock },
  ) {}

  async execute(input: {
    actor: User;
    id: string;
    decision: 'posted' | 'dismissed';
  }): Promise<Result<SocialPost, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const post = await this.deps.socialPosts.findById(input.id);
    if (post?.status !== 'pending') return fail('not_found');
    const decided: SocialPost = {
      ...post,
      status: input.decision,
      decidedAt: this.deps.clock.now(),
    };
    await this.deps.socialPosts.saveAll([decided]);
    return ok(decided);
  }
}
