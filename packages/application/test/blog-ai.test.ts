import { describe, expect, it } from 'vitest';
import {
  err,
  ok,
  type BlogDraftText,
  type BlogPostId,
  type BlogTopic,
  type Job,
  type User,
} from '@thp/domain';
import type {
  AiCostMeter,
  BlogPostRequest,
  BlogPostWriter,
  BlogTopicRequest,
  BlogTopicSuggester,
  BlogTranslationRequest,
  BlogTranslator,
} from '@thp/ports';
import {
  aBlogPost,
  aBlogTranslation,
  aUser,
  FixedBusinessMetrics,
  FixedClock,
  InMemoryAiSpendLedger,
  InMemoryBlogPostRepository,
  InMemoryJobQueue,
  SequentialIdGenerator,
  unwrap,
} from '@thp/testing';
import {
  BlogDraftHandler,
  BlogTopicsHandler,
  BlogTranslateHandler,
  StartBlogDraft,
  StartBlogTopics,
  StartBlogTranslation,
} from '../src/index.ts';

const owner = aUser({ id: 'owner' as User['id'], role: 'super_admin', name: 'Juan Torres' });
const teacher = aUser({ role: 'teacher' });
const topic: BlogTopic = {
  title: 'Planning a week in one sitting',
  angle: 'A routine for busy teachers.',
  category: 'lesson-planning',
};
const drafted: BlogDraftText = {
  title: 'Planning a week in one sitting',
  description: 'A simple routine to plan a whole week of lessons in one sitting, step by step.',
  body: '## Start\n\nA long useful article.',
};

class Meter implements AiCostMeter {
  total = 0;
  start() {
    this.total = 0;
  }
  spentMicros() {
    return this.total;
  }
}

/** Writers that charge the meter like a real model and answer as scripted. */
const writers = (meter: Meter, fails = false) => {
  const asked: {
    topics: BlogTopicRequest[];
    posts: BlogPostRequest[];
    translations: BlogTranslationRequest[];
  } = {
    topics: [],
    posts: [],
    translations: [],
  };
  const answer = <T>(value: T) => {
    meter.total += 20_000;
    return Promise.resolve(fails ? err({ code: 'ai_unavailable' as const }) : ok(value));
  };
  const suggester: BlogTopicSuggester = {
    suggest: (request) => {
      asked.topics.push(request);
      return answer([topic, { ...topic, title: 'Two' }, { ...topic, title: 'Three' }]);
    },
  };
  const writer: BlogPostWriter = {
    write: (request) => {
      asked.posts.push(request);
      return answer(drafted);
    },
  };
  const translator: BlogTranslator = {
    translate: (request) => {
      asked.translations.push(request);
      return answer({ ...request.text, title: `${request.text.title} (${request.to})` });
    },
  };
  return { asked, suggester, writer, translator };
};

const setup = (options: { capCents?: number; fails?: boolean } = {}) => {
  const clock = new FixedClock(new Date('2026-12-03T12:00:00Z'));
  const ids = new SequentialIdGenerator('id');
  const meter = new Meter();
  const ai = writers(meter, options.fails);
  const deps = {
    blogPosts: new InMemoryBlogPostRepository(),
    jobs: new InMemoryJobQueue(clock, ids),
    aiSpend: new InMemoryAiSpendLedger(),
    businessMetrics: new FixedBusinessMetrics(undefined, ['Does it grade essays?']),
    blogTopicSuggester: ai.suggester,
    blogPostWriter: ai.writer,
    blogTranslator: ai.translator,
    meter,
    ids,
    clock,
    capCents: options.capCents ?? 2500,
  };
  return {
    deps,
    ai,
    startTopics: new StartBlogTopics(deps),
    startDraft: new StartBlogDraft(deps),
    startTranslation: new StartBlogTranslation(deps),
    topics: new BlogTopicsHandler(deps),
    draft: new BlogDraftHandler(deps),
    translate: new BlogTranslateHandler(deps),
  };
};

const jobOf = async (world: ReturnType<typeof setup>, id: Job['id']): Promise<Job> => {
  const job = await world.deps.jobs.findForOwner(owner.schoolId, owner.id, id);
  if (job === null) throw new Error('no job');
  return job;
};

describe('starting the blog’s AI help', () => {
  it('is for super admins only', async () => {
    const world = setup();
    const forbidden = { ok: false, error: { code: 'forbidden' } };
    expect(await world.startTopics.execute({ actor: teacher, locale: 'en' })).toEqual(forbidden);
    expect(await world.startDraft.execute({ actor: teacher, locale: 'en', topic })).toEqual(
      forbidden,
    );
  });

  it('refuses to start once the month’s budget cannot pay for it', async () => {
    const world = setup({ capCents: 1 });
    expect(await world.startTopics.execute({ actor: owner, locale: 'en' })).toEqual({
      ok: false,
      error: { code: 'over_budget' },
    });
  });

  it('needs a topic with a title and a real category to draft', async () => {
    const world = setup();
    expect(
      (
        await world.startDraft.execute({
          actor: owner,
          locale: 'en',
          topic: { ...topic, title: ' ' },
        })
      ).ok,
    ).toBe(false);
  });
});

describe('the jobs (in the worker)', () => {
  it('suggest topics from the blog’s titles and visitors’ questions, recording the cost', async () => {
    const world = setup();
    await world.deps.blogPosts.save(aBlogPost());
    const job = unwrap(await world.startTopics.execute({ actor: owner, locale: 'es' }));
    const result = unwrap(await world.topics.handle(await jobOf(world, job.id)));
    expect(result.topics).toContainEqual(topic);
    expect(world.ai.asked.topics[0]).toMatchObject({
      language: 'es',
      existingTitles: ['Lesson plans in Spanish'],
      visitorQuestions: ['Does it grade essays?'],
    });
    expect(await world.deps.aiSpend.spentInMonth('2026-12')).toBe(20_000);
  });

  it('draft a whole post as a new draft by its writer, never published', async () => {
    const world = setup();
    const job = unwrap(await world.startDraft.execute({ actor: owner, locale: 'en', topic }));
    const { postId } = unwrap(await world.draft.handle(await jobOf(world, job.id))) as {
      postId: BlogPostId;
    };
    const post = await world.deps.blogPosts.findById(postId);
    expect(post).toMatchObject({ author: 'Juan Torres', category: 'lesson-planning' });
    expect(post?.translations).toMatchObject([
      { locale: 'en', title: drafted.title, body: drafted.body, status: 'draft' },
    ]);
  });

  it('translate into the languages asked for, as drafts, never over a published version', async () => {
    const world = setup();
    const post = aBlogPost({
      translations: [
        aBlogTranslation({ title: 'Plans' }),
        aBlogTranslation({
          locale: 'fr',
          slug: 'plans-fr',
          status: 'published',
          publishedAt: new Date(),
        }),
      ],
    });
    await world.deps.blogPosts.save(post);
    const job = unwrap(
      await world.startTranslation.execute({
        actor: owner,
        postId: post.id,
        from: 'en',
        to: ['es', 'fr', 'en'],
      }),
    );
    unwrap(await world.translate.handle(await jobOf(world, job.id)));
    const saved = await world.deps.blogPosts.findById(post.id);
    const spanish = saved?.translations.find((t) => t.locale === 'es');
    expect(spanish).toMatchObject({ title: 'Plans (es)', status: 'draft', slug: 'plans-es' });
    expect(saved?.translations.find((t) => t.locale === 'fr')?.status).toBe('published');
    expect(world.ai.asked.translations.map((r) => r.to)).toEqual(['es']);
  });

  it('fail when the AI fails, still recording what it cost, and change nothing', async () => {
    const world = setup({ fails: true });
    const job = unwrap(await world.startDraft.execute({ actor: owner, locale: 'en', topic }));
    expect(await world.draft.handle(await jobOf(world, job.id))).toEqual({
      ok: false,
      error: { code: 'ai_unavailable' },
    });
    expect(await world.deps.blogPosts.listAll()).toEqual([]);
    expect(await world.deps.aiSpend.spentInMonth('2026-12')).toBe(20_000);
  });

  it('do not run once the budget is used up since they were started', async () => {
    const world = setup({ capCents: 20 });
    const job = unwrap(await world.startTopics.execute({ actor: owner, locale: 'en' }));
    await world.deps.aiSpend.record({
      month: '2026-12',
      feature: 'brief',
      costMicros: 199_000,
      at: new Date(),
    });
    expect(await world.topics.handle(await jobOf(world, job.id))).toEqual({
      ok: false,
      error: { code: 'over_budget' },
    });
    expect(world.ai.asked.topics).toEqual([]);
  });
});
