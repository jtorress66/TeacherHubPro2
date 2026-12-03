import {
  blogAiEstimateMicros,
  blogJobKinds,
  chatFacts,
  err,
  invalid,
  isBlogCategory,
  isLanguage,
  ok,
  slugify,
  type BlogPost,
  type BlogPostId,
  type BlogTopic,
  type BlogTranslation,
  type Job,
  type JobFailure,
  type Language,
  type Result,
  type User,
} from '@thp/domain';
import type {
  AiCostMeter,
  BlogPostRepository,
  BlogPostWriter,
  BlogTopicSuggester,
  BlogTranslator,
  BusinessMetrics,
  IdGenerator,
  JobQueue,
} from '@thp/ports';
import { requireSuperAdmin } from '../admin/admin-access.ts';
import { budgetLeft, recordSpend, type BudgetDeps } from '../business/budget.ts';
import { fail, type UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';
import { freeSlug } from './blog.ts';

// The blog's AI help: each request becomes a background job the worker runs. A job only starts,
// and only runs, when the month's business-assistant budget can pay for it; what it costs is
// recorded. Everything it writes is a draft.

const feature = 'blog';
const questionsSince = 30 * 24 * 60 * 60 * 1000;

interface StartDeps extends BudgetDeps {
  readonly jobs: JobQueue;
}

async function enqueue(
  deps: StartDeps,
  actor: User,
  kind: string,
  estimate: number,
  payload: unknown,
): Promise<Result<Job, UseCaseError>> {
  const allowed = requireSuperAdmin(actor);
  if (!allowed.ok) return allowed;
  if ((await budgetLeft(deps)) < estimate) return fail('over_budget');
  return ok(
    await deps.jobs.enqueue({ schoolId: actor.schoolId, ownerId: actor.id, kind, payload }),
  );
}

/** "Suggest topics": 3 to 5 ideas, from what visitors ask and what the blog already has. */
export class StartBlogTopics {
  constructor(private readonly deps: StartDeps) {}

  execute(input: { actor: User; locale: Language }): Promise<Result<Job, UseCaseError>> {
    return enqueue(
      this.deps,
      input.actor,
      blogJobKinds.topics,
      blogAiEstimateMicros({ kind: 'topics' }),
      { language: input.locale },
    );
  }
}

/** "Draft this post": a whole post on a topic, saved as a new draft. */
export class StartBlogDraft {
  constructor(private readonly deps: StartDeps) {}

  async execute(input: {
    actor: User;
    locale: Language;
    /** As typed or picked; checked here. */
    topic: { readonly title: string; readonly angle: string; readonly category: string };
  }): Promise<Result<Job, UseCaseError>> {
    const title = input.topic.title.trim();
    const { category } = input.topic;
    if (title === '') return invalid('title', 'required');
    if (!isBlogCategory(category)) return invalid('category', 'not_allowed');
    return enqueue(
      this.deps,
      input.actor,
      blogJobKinds.draft,
      blogAiEstimateMicros({ kind: 'draft' }),
      {
        language: input.locale,
        topic: { title, angle: input.topic.angle.trim(), category } satisfies BlogTopic,
        author: input.actor.name,
      },
    );
  }
}

/** "Translate": the chosen version into other languages, as drafts. Published versions are kept. */
export class StartBlogTranslation {
  constructor(private readonly deps: StartDeps & { readonly blogPosts: BlogPostRepository }) {}

  async execute(input: {
    actor: User;
    postId: BlogPostId;
    from: Language;
    to: readonly Language[];
  }): Promise<Result<Job, UseCaseError>> {
    const allowed = requireSuperAdmin(input.actor);
    if (!allowed.ok) return allowed;
    const post = await this.deps.blogPosts.findById(input.postId);
    const source = post?.translations.find((t) => t.locale === input.from);
    if (post === null || source === undefined) return fail('not_found');
    const targets = translatable(post, input.from, input.to);
    if (targets.length === 0) return invalid('to', 'required');
    return enqueue(
      this.deps,
      input.actor,
      blogJobKinds.translate,
      blogAiEstimateMicros({ kind: 'translate', languages: targets.length }),
      { postId: post.id, from: input.from, to: targets },
    );
  }
}

/** The languages that may be (re)written: not the source, and not already published. */
const translatable = (post: BlogPost, from: Language, to: readonly Language[]): Language[] =>
  [...new Set(to)].filter(
    (locale) =>
      locale !== from && post.translations.find((t) => t.locale === locale)?.status !== 'published',
  );

interface HandlerDeps extends BudgetDeps {
  readonly meter: AiCostMeter;
}

type JobResult<T> = Promise<Result<T, { readonly code: JobFailure }>>;

/** Runs the AI part of a job under the budget, recording its cost however it ends. */
async function metered<T>(
  deps: HandlerDeps,
  estimate: number,
  work: () => Promise<Result<T, { readonly code: JobFailure }>>,
): JobResult<T> {
  if ((await budgetLeft(deps)) < estimate) return err({ code: 'over_budget' });
  deps.meter.start();
  try {
    return await work();
  } finally {
    await recordSpend(deps, feature, deps.meter.spentMicros());
  }
}

const payloadOf = (job: Job): Readonly<Record<string, unknown>> =>
  typeof job.payload === 'object' && job.payload !== null
    ? (job.payload as Readonly<Record<string, unknown>>)
    : {};

export class BlogTopicsHandler implements JobHandler {
  readonly kind = blogJobKinds.topics;

  constructor(
    private readonly deps: HandlerDeps & {
      readonly blogPosts: BlogPostRepository;
      readonly businessMetrics: BusinessMetrics;
      readonly blogTopicSuggester: BlogTopicSuggester;
    },
  ) {}

  async handle(job: Job): JobResult<{ readonly topics: readonly BlogTopic[] }> {
    const { language } = payloadOf(job);
    if (!isLanguage(language)) return err({ code: 'failed' });
    const now = this.deps.clock.now();
    const [posts, questions] = await Promise.all([
      this.deps.blogPosts.listAll(),
      this.deps.businessMetrics.visitorQuestions(new Date(now.getTime() - questionsSince), 30),
    ]);
    return metered(this.deps, blogAiEstimateMicros({ kind: 'topics' }), async () => {
      const topics = await this.deps.blogTopicSuggester.suggest({
        language,
        existingTitles: posts.flatMap((post) => post.translations.map((t) => t.title)),
        visitorQuestions: questions,
        facts: chatFacts(),
      });
      return topics.ok ? ok({ topics: topics.value }) : topics;
    });
  }
}

export class BlogDraftHandler implements JobHandler {
  readonly kind = blogJobKinds.draft;

  constructor(
    private readonly deps: HandlerDeps & {
      readonly blogPosts: BlogPostRepository;
      readonly blogPostWriter: BlogPostWriter;
      readonly ids: IdGenerator;
    },
  ) {}

  async handle(job: Job): JobResult<{ readonly postId: BlogPostId; readonly locale: Language }> {
    const { language, topic, author } = payloadOf(job) as {
      language?: unknown;
      topic?: BlogTopic;
      author?: unknown;
    };
    if (!isLanguage(language) || topic === undefined || !isBlogCategory(topic.category)) {
      return err({ code: 'failed' });
    }
    return metered(this.deps, blogAiEstimateMicros({ kind: 'draft' }), async () => {
      const draft = await this.deps.blogPostWriter.write({ language, topic, facts: chatFacts() });
      if (!draft.ok) return draft;
      const id = this.deps.ids.next() as BlogPostId;
      const now = this.deps.clock.now();
      const fallback = `post-${id
        .toLowerCase()
        .replace(/[^a-z0-9]/gu, '')
        .slice(-8)}`;
      const slug = await freeSlug(
        this.deps.blogPosts,
        language,
        slugify(draft.value.title) || fallback,
        null,
      );
      await this.deps.blogPosts.save({
        id,
        category: topic.category,
        coverKey: null,
        author: typeof author === 'string' ? author : 'TeacherHubPro',
        createdAt: now,
        translations: [
          {
            locale: language,
            slug,
            ...draft.value,
            coverAlt: '',
            status: 'draft',
            publishedAt: null,
            updatedAt: now,
          },
        ],
      });
      return ok({ postId: id, locale: language });
    });
  }
}

export class BlogTranslateHandler implements JobHandler {
  readonly kind = blogJobKinds.translate;

  constructor(
    private readonly deps: HandlerDeps & {
      readonly blogPosts: BlogPostRepository;
      readonly blogTranslator: BlogTranslator;
    },
  ) {}

  async handle(job: Job): JobResult<{ readonly postId: BlogPostId; readonly done: Language[] }> {
    const { postId, from, to } = payloadOf(job) as {
      postId?: BlogPostId;
      from?: unknown;
      to?: unknown;
    };
    if (postId === undefined || !isLanguage(from) || !Array.isArray(to))
      return err({ code: 'failed' });
    const post = await this.deps.blogPosts.findById(postId);
    const source = post?.translations.find((t) => t.locale === from);
    if (post === null || source === undefined) return err({ code: 'failed' });
    const targets = translatable(post, from, to.filter(isLanguage));
    return metered(
      this.deps,
      blogAiEstimateMicros({ kind: 'translate', languages: targets.length }),
      async () => {
        const done: BlogTranslation[] = [];
        for (const locale of targets) {
          const translated = await this.deps.blogTranslator.translate({
            from,
            to: locale,
            text: { title: source.title, description: source.description, body: source.body },
          });
          if (!translated.ok) return translated;
          const current = post.translations.find((t) => t.locale === locale);
          done.push({
            locale,
            slug:
              current?.slug ??
              (await freeSlug(
                this.deps.blogPosts,
                locale,
                slugify(translated.value.title) || `${source.slug}-${locale}`,
                post.id,
              )),
            ...translated.value,
            coverAlt: current?.coverAlt ?? '',
            status: 'draft',
            publishedAt: current?.publishedAt ?? null,
            updatedAt: this.deps.clock.now(),
          });
        }
        // Read again, so edits made while the job ran are kept for the other languages.
        // A version published meanwhile is never replaced by a draft.
        const latest = (await this.deps.blogPosts.findById(post.id)) ?? post;
        const live = new Set(
          latest.translations.filter((t) => t.status === 'published').map((t) => t.locale),
        );
        const written = new Set(done.map((t) => t.locale).filter((l) => !live.has(l)));
        await this.deps.blogPosts.save({
          ...latest,
          translations: [
            ...latest.translations.filter((t) => !written.has(t.locale)),
            ...done.filter((t) => written.has(t.locale)),
          ],
        });
        return ok({ postId: post.id, done: [...written] });
      },
    );
  }
}
