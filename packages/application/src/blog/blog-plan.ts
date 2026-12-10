import {
  aiEstimateForAutoPost,
  autoPostJobKind,
  blogKinds,
  blogPostsAhead,
  briefDay,
  nextPublishSlot,
  ok,
  postsToDraft,
  publishProblems,
  validateBlogPlan,
  invalid,
  type BlogPlan,
  type BlogPost,
  type BlogPostId,
  type Language,
  type LocalDate,
  type Result,
  type User,
} from '@thp/domain';
import type {
  BlogPlanRepository,
  BlogPostRepository,
  Clock,
  JobQueue,
  UserDirectory,
} from '@thp/ports';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import { budgetLeft, type BudgetDeps } from '../business/budget.ts';
import { fail, type UseCaseError } from '../errors.ts';

// The blog's content plan: the publishing days, approving posts into the next free slot, the
// worker publishing them when their time comes, and the assistant keeping a week of drafts ready.

interface PlanDeps {
  readonly blogPlans: BlogPlanRepository;
}

interface PostDeps {
  readonly blogPosts: BlogPostRepository;
  readonly clock: Clock;
}

export interface BlogPlanPage {
  readonly plan: BlogPlan;
  readonly lastFilledDay: LocalDate | null;
  /** "Write drafts now" was asked and the worker has not started on it yet. */
  readonly fillPending: boolean;
  /** Drafts the assistant is writing right now. */
  readonly writing: number;
  /** The plan is on but this month's budget cannot pay for one more automatic post. */
  readonly budgetTooLow: boolean;
}

export class GetBlogPlan {
  constructor(
    private readonly deps: PlanDeps &
      BudgetDeps & { readonly jobs: Pick<JobQueue, 'countUnfinished'> },
  ) {}

  async execute(input: { actor: User }): Promise<Result<BlogPlanPage, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const [stored, left, ...writing] = await Promise.all([
      this.deps.blogPlans.get(),
      budgetLeft(this.deps),
      ...blogKinds.map((kind) => this.deps.jobs.countUnfinished(autoPostJobKind[kind])),
    ]);
    const { enabled, days, resourceDays, hour, language, translateTo } = stored;
    const plan = { enabled, days, resourceDays, hour, language, translateTo };
    return ok({
      plan,
      lastFilledDay: stored.lastFilledDay,
      // The worker never starts a fill while the plan is off, so there is nothing to wait for.
      fillPending: enabled && stored.fillRequested,
      writing: writing.reduce((sum, count) => sum + count, 0),
      budgetTooLow: enabled && left < aiEstimateForAutoPost(plan),
    });
  }
}

export class SaveBlogPlan {
  constructor(private readonly deps: PlanDeps) {}

  async execute(input: {
    actor: User;
    /** As sent from the form; checked here. */
    form: {
      readonly enabled: boolean;
      readonly days: readonly string[];
      readonly resourceDays: readonly string[];
      readonly hour: string;
      readonly language: string;
      readonly translateTo: readonly string[];
    };
  }): Promise<Result<BlogPlan, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const plan = validateBlogPlan(input.form);
    if (!plan.ok) return plan;
    await this.deps.blogPlans.save(plan.value);
    return ok(plan.value);
  }
}

/** "Write drafts now": the worker fills the week within a minute, not waiting for tomorrow. */
export class RequestBlogFill {
  constructor(private readonly deps: PlanDeps) {}

  async execute(input: { actor: User }): Promise<Result<true, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    await this.deps.blogPlans.requestFill();
    return ok(true);
  }
}

async function postToChange(
  deps: PostDeps,
  actor: User,
  postId: BlogPostId,
): Promise<Result<BlogPost, UseCaseError>> {
  const allowed = requireSuperAdmin(actor);
  if (!allowed.ok) return allowed;
  const post = await deps.blogPosts.findById(postId);
  return post === null ? fail('not_found') : ok(post);
}

/**
 * "Approve and schedule": the post goes out in the plan's next slot free of its kind (posts and
 * free resources each have their own days). The version being read must be ready to publish;
 * when the time comes, every ready version goes out.
 */
export class ScheduleBlogPost {
  constructor(private readonly deps: PostDeps & PlanDeps) {}

  async execute(input: {
    actor: User;
    postId: BlogPostId;
    locale: Language;
  }): Promise<Result<BlogPost, UseCaseError>> {
    const post = await postToChange(this.deps, input.actor, input.postId);
    if (!post.ok) return post;
    if (post.value.scheduledFor !== null) return post;
    const version = post.value.translations.find((t) => t.locale === input.locale);
    if (version === undefined) return fail('not_found');
    const [problem] = publishProblems(version, { hasCover: post.value.coverKey !== null });
    if (problem !== undefined) {
      return invalid(problem, problem === 'coverAlt' ? 'required' : 'too_short');
    }
    if (version.status === 'published') return invalid('status', 'not_allowed');
    const [plan, posts] = await Promise.all([
      this.deps.blogPlans.get(),
      this.deps.blogPosts.listAll(),
    ]);
    const { kind } = post.value;
    const taken = posts.flatMap((p) =>
      p.scheduledFor === null || p.kind !== kind ? [] : [p.scheduledFor],
    );
    const saved = {
      ...post.value,
      scheduledFor: nextPublishSlot(plan, kind, this.deps.clock.now(), taken),
    };
    await this.deps.blogPosts.save(saved);
    return ok(saved);
  }
}

export class UnscheduleBlogPost {
  constructor(private readonly deps: PostDeps) {}

  async execute(input: {
    actor: User;
    postId: BlogPostId;
  }): Promise<Result<BlogPost, UseCaseError>> {
    const post = await postToChange(this.deps, input.actor, input.postId);
    if (!post.ok) return post;
    const saved = { ...post.value, scheduledFor: null };
    await this.deps.blogPosts.save(saved);
    return ok(saved);
  }
}

/**
 * The worker, every minute: publishes each scheduled post whose time has come (its ready
 * versions; the others stay drafts) and takes it off the schedule. Returns how many.
 */
export class PublishDueBlogPosts {
  constructor(private readonly deps: PostDeps) {}

  async execute(): Promise<number> {
    const now = this.deps.clock.now();
    const due = (await this.deps.blogPosts.listAll()).filter(
      (post) => post.scheduledFor !== null && post.scheduledFor <= now,
    );
    for (const post of due) {
      const hasCover = post.coverKey !== null;
      await this.deps.blogPosts.save({
        ...post,
        scheduledFor: null,
        translations: post.translations.map((t) =>
          t.status === 'draft' && publishProblems(t, { hasCover }).length === 0
            ? { ...t, status: 'published', publishedAt: t.publishedAt ?? now, updatedAt: now }
            : t,
        ),
      });
    }
    return due.length;
  }
}

/**
 * The worker, every minute: once a day (or when a super admin asks), starts one assistant job
 * per post missing from the week ahead, as many as the month's budget can pay for. The drafts
 * being written count as ahead, so asking twice never pays for the same post twice.
 */
export class FillBlogQueue {
  constructor(
    private readonly deps: PostDeps &
      PlanDeps &
      BudgetDeps & {
        readonly jobs: JobQueue;
        readonly userDirectory: Pick<UserDirectory, 'listByRole'>;
      },
  ) {}

  async execute(): Promise<{ readonly started: number }> {
    const { deps } = this;
    const plan = await deps.blogPlans.get();
    const none = { started: 0 };
    if (!plan.enabled) return none;
    // With no super admin to write as, the day's fill (or a request for one) waits for the next
    // check instead of being used up.
    const [author] = await deps.userDirectory.listByRole('super_admin');
    if (author === undefined) return none;
    const now = deps.clock.now();
    if (!(await deps.blogPlans.claimFill(briefDay(now)))) return none;
    const posts = await deps.blogPosts.listAll();
    let affordable = Math.floor((await budgetLeft(deps)) / aiEstimateForAutoPost(plan));
    let started = 0;
    // Posts first, then free resources, while the month's budget lasts.
    for (const kind of blogKinds) {
      const writing = await deps.jobs.countUnfinished(autoPostJobKind[kind]);
      const missing = postsToDraft(plan, kind, blogPostsAhead(posts, now, kind) + writing);
      const starting = Math.max(0, Math.min(missing, affordable));
      for (let i = 0; i < starting; i++) {
        await deps.jobs.enqueue({
          schoolId: author.schoolId,
          ownerId: author.id,
          kind: autoPostJobKind[kind],
          payload: { language: plan.language, translateTo: plan.translateTo, author: author.name },
        });
      }
      affordable -= starting;
      started += starting;
    }
    return { started };
  }
}
