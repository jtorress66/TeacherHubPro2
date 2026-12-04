import { describe, expect, it } from 'vitest';
import {
  defaultBlogPlan,
  ok,
  type BlogDraftText,
  type BlogPost,
  type BlogPostId,
  type BlogTopic,
  type User,
} from '@thp/domain';
import type {
  AiCostMeter,
  BlogPostWriter,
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
  InMemoryBlogPlanRepository,
  InMemoryBlogPostRepository,
  InMemoryJobQueue,
  SequentialIdGenerator,
  unwrap,
} from '@thp/testing';
import {
  BlogAutoPostHandler,
  FillBlogQueue,
  GetBlogPlan,
  PublishDueBlogPosts,
  RequestBlogFill,
  SaveBlogPlan,
  ScheduleBlogPost,
  UnscheduleBlogPost,
} from '../src/index.ts';

const owner = aUser({ id: 'owner' as User['id'], role: 'super_admin', name: 'Juan Torres' });
const teacher = aUser({ role: 'teacher' });
const forbidden = { ok: false, error: { code: 'forbidden' } };
// Wednesday 2026-12-02, 10:00 in Puerto Rico.
const wednesday = new Date('2026-12-02T14:00:00Z');
const thursdaySeven = new Date('2026-12-03T11:00:00Z');

const topics: BlogTopic[] = [
  { title: 'Already written', angle: 'x', category: 'grading' },
  { title: 'Rubrics in ten minutes', angle: 'A quick routine.', category: 'grading' },
];
const drafted: BlogDraftText = {
  title: 'Rubrics in ten minutes',
  description: 'A quick routine to build a fair rubric for any assignment, in ten minutes or less.',
  body: '## Start\n\n' + 'A long useful article for teachers. '.repeat(20),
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

const setup = (options: { capCents?: number } = {}) => {
  const clock = new FixedClock(wednesday);
  const ids = new SequentialIdGenerator('id');
  const meter = new Meter();
  const translations: BlogTranslationRequest[] = [];
  const charge = <T>(value: T) => {
    meter.total += 20_000;
    return Promise.resolve(ok(value));
  };
  const suggester: BlogTopicSuggester = { suggest: () => charge(topics) };
  const writer: BlogPostWriter = { write: () => charge(drafted) };
  const translator: BlogTranslator = {
    translate: (request) => {
      translations.push(request);
      return charge({ ...request.text, title: `${request.text.title} (${request.to})` });
    },
  };
  const deps = {
    blogPosts: new InMemoryBlogPostRepository(),
    blogPlans: new InMemoryBlogPlanRepository(),
    jobs: new InMemoryJobQueue(clock, ids),
    aiSpend: new InMemoryAiSpendLedger(),
    businessMetrics: new FixedBusinessMetrics(),
    userDirectory: { listByRole: () => Promise.resolve([owner]) },
    blogTopicSuggester: suggester,
    blogPostWriter: writer,
    blogTranslator: translator,
    meter,
    ids,
    clock,
    capCents: options.capCents ?? 2500,
  };
  return {
    clock,
    deps,
    translations,
    getPlan: new GetBlogPlan(deps),
    savePlan: new SaveBlogPlan(deps),
    requestFill: new RequestBlogFill(deps),
    schedule: new ScheduleBlogPost(deps),
    unschedule: new UnscheduleBlogPost(deps),
    publishDue: new PublishDueBlogPosts(deps),
    fill: new FillBlogQueue(deps),
    auto: new BlogAutoPostHandler(deps),
  };
};

const planForm = {
  enabled: true,
  days: ['Mon', 'Tue', 'Thu', 'Fri'],
  hour: '7',
  language: 'en',
  translateTo: ['es'],
};

/** A finished English draft (and a short Spanish one) ready to approve. */
async function readyPost(
  world: ReturnType<typeof setup>,
  id = 'p1',
  origin: BlogPost['origin'] = 'assistant',
) {
  const post = aBlogPost({
    id: id as BlogPostId,
    origin,
    translations: [
      aBlogTranslation({ slug: id }),
      aBlogTranslation({ locale: 'es', slug: `${id}-es`, description: 'Corta.' }),
    ],
  });
  await world.deps.blogPosts.save(post);
  return post;
}

describe('the content plan (super admins only)', () => {
  it('is the default until saved, and keeps what a super admin saves', async () => {
    const world = setup();
    expect(unwrap(await world.getPlan.execute({ actor: owner })).plan).toEqual(defaultBlogPlan);
    unwrap(await world.savePlan.execute({ actor: owner, form: { ...planForm, hour: '9' } }));
    expect(unwrap(await world.getPlan.execute({ actor: owner })).plan).toMatchObject({
      enabled: true,
      hour: 9,
    });
  });

  it('says what is wrong with a plan', async () => {
    const world = setup();
    expect(await world.savePlan.execute({ actor: owner, form: { ...planForm, days: [] } })).toEqual(
      { ok: false, error: { field: 'days', code: 'required' } },
    );
  });

  it('says when drafts are about to start or are being written, so the page can wait for them', async () => {
    const world = setup();
    unwrap(await world.savePlan.execute({ actor: owner, form: planForm }));
    const progress = async () => {
      const { fillPending, writing } = unwrap(await world.getPlan.execute({ actor: owner }));
      return { fillPending, writing };
    };
    expect(await progress()).toEqual({ fillPending: false, writing: 0 });
    unwrap(await world.requestFill.execute({ actor: owner }));
    expect(await progress()).toEqual({ fillPending: true, writing: 0 });
    unwrap(await world.savePlan.execute({ actor: owner, form: { ...planForm, enabled: false } }));
    expect(await progress()).toEqual({ fillPending: false, writing: 0 });
    unwrap(await world.savePlan.execute({ actor: owner, form: planForm }));
    await world.fill.execute();
    expect(await progress()).toEqual({ fillPending: false, writing: 4 });
    for (const job of world.deps.jobs.all()) await world.deps.jobs.complete(job.id, null);
    expect(await progress()).toEqual({ fillPending: false, writing: 0 });
  });

  it('says when the month’s budget cannot pay for one more automatic post', async () => {
    // An automatic post with one translation may cost up to 28 cents.
    const low = setup({ capCents: 20 });
    unwrap(await low.savePlan.execute({ actor: owner, form: planForm }));
    expect(unwrap(await low.getPlan.execute({ actor: owner })).budgetTooLow).toBe(true);
    const enough = setup({ capCents: 50 });
    unwrap(await enough.savePlan.execute({ actor: owner, form: planForm }));
    expect(unwrap(await enough.getPlan.execute({ actor: owner })).budgetTooLow).toBe(false);
    // While the plan is off, there is nothing to warn about.
    expect(
      unwrap(await setup({ capCents: 20 }).getPlan.execute({ actor: owner })).budgetTooLow,
    ).toBe(false);
  });

  it('refuses everyone else', async () => {
    const world = setup();
    expect(await world.getPlan.execute({ actor: teacher })).toEqual(forbidden);
    expect(await world.savePlan.execute({ actor: teacher, form: planForm })).toEqual(forbidden);
    expect(await world.requestFill.execute({ actor: teacher })).toEqual(forbidden);
  });
});

describe('approving and scheduling a post', () => {
  it('puts it in the next free publishing slot, after the posts already scheduled', async () => {
    const world = setup();
    await readyPost(world, 'p1');
    await readyPost(world, 'p2');
    const first = unwrap(
      await world.schedule.execute({ actor: owner, postId: 'p1' as BlogPostId, locale: 'en' }),
    );
    const second = unwrap(
      await world.schedule.execute({ actor: owner, postId: 'p2' as BlogPostId, locale: 'en' }),
    );
    expect(first.scheduledFor).toEqual(thursdaySeven);
    expect(second.scheduledFor).toEqual(new Date('2026-12-04T11:00:00Z'));
  });

  it('needs the version being approved to be ready to publish', async () => {
    const world = setup();
    await readyPost(world);
    expect(
      await world.schedule.execute({ actor: owner, postId: 'p1' as BlogPostId, locale: 'es' }),
    ).toEqual({
      ok: false,
      error: { field: 'description', code: 'too_short' },
    });
  });

  it('can be taken off the schedule, and is for super admins only', async () => {
    const world = setup();
    await readyPost(world);
    const postId = 'p1' as BlogPostId;
    expect(await world.schedule.execute({ actor: teacher, postId, locale: 'en' })).toEqual(
      forbidden,
    );
    unwrap(await world.schedule.execute({ actor: owner, postId, locale: 'en' }));
    expect(await world.unschedule.execute({ actor: teacher, postId })).toEqual(forbidden);
    expect(
      unwrap(await world.unschedule.execute({ actor: owner, postId })).scheduledFor,
    ).toBeNull();
  });
});

describe('publishing scheduled posts when their time comes', () => {
  it('publishes every ready version, leaves the others as drafts, and clears the schedule', async () => {
    const world = setup();
    await readyPost(world);
    unwrap(
      await world.schedule.execute({ actor: owner, postId: 'p1' as BlogPostId, locale: 'en' }),
    );
    expect(await world.publishDue.execute()).toBe(0);
    world.clock.advanceBy(thursdaySeven.getTime() - wednesday.getTime());
    expect(await world.publishDue.execute()).toBe(1);
    const post = await world.deps.blogPosts.findById('p1' as BlogPostId);
    expect(post?.scheduledFor).toBeNull();
    expect(post?.translations.map((t) => [t.locale, t.status, t.publishedAt])).toEqual([
      ['en', 'published', thursdaySeven],
      ['es', 'draft', null],
    ]);
    expect(await world.publishDue.execute()).toBe(0);
  });
});

describe('the assistant keeping a week of drafts ready', () => {
  it('does nothing while the plan is off', async () => {
    const world = setup();
    expect(await world.fill.execute()).toEqual({ started: 0 });
    expect(world.deps.jobs.all()).toEqual([]);
  });

  it('starts one job per missing post, once a day, as the first super admin', async () => {
    const world = setup();
    unwrap(await world.savePlan.execute({ actor: owner, form: planForm }));
    await readyPost(world, 'waiting');
    expect(await world.fill.execute()).toEqual({ started: 3 });
    expect(world.deps.jobs.all().map((job) => [job.kind, job.ownerId, job.payload])).toEqual(
      Array(3).fill([
        'blog.auto',
        owner.id,
        { language: 'en', translateTo: ['es'], author: 'Juan Torres' },
      ]),
    );
    expect(await world.fill.execute()).toEqual({ started: 0 });
  });

  it('fills again the same day when asked, counting drafts waiting and drafts being written', async () => {
    const world = setup();
    unwrap(
      await world.savePlan.execute({ actor: owner, form: { ...planForm, days: ['Mon', 'Fri'] } }),
    );
    expect(await world.fill.execute()).toEqual({ started: 2 });
    unwrap(await world.requestFill.execute({ actor: owner }));
    expect(await world.fill.execute()).toEqual({ started: 0 });
    for (const job of world.deps.jobs.all()) await world.deps.jobs.complete(job.id, null);
    await readyPost(world, 'now-waiting');
    unwrap(await world.requestFill.execute({ actor: owner }));
    expect(await world.fill.execute()).toEqual({ started: 1 });
  });

  it('starts only what the month’s budget can pay for', async () => {
    // 50 cents left; an automatic post with one translation may cost up to 28 cents.
    const world = setup({ capCents: 50 });
    unwrap(await world.savePlan.execute({ actor: owner, form: planForm }));
    expect(await world.fill.execute()).toEqual({ started: 1 });
  });

  it('writes a new topic, drafts it and translates it, as the assistant’s draft', async () => {
    const world = setup();
    await world.deps.blogPosts.save(
      aBlogPost({
        id: 'old' as BlogPostId,
        translations: [aBlogTranslation({ title: 'Already written' })],
      }),
    );
    unwrap(await world.savePlan.execute({ actor: owner, form: planForm }));
    await world.fill.execute();
    const job = world.deps.jobs.all()[0];
    if (job === undefined) throw new Error('no job');
    const done = unwrap(await world.auto.handle(job));
    const post = await world.deps.blogPosts.findById(done.postId);
    expect(post).toMatchObject({
      origin: 'assistant',
      scheduledFor: null,
      category: 'grading',
      author: 'Juan Torres',
    });
    expect(post?.translations.map((t) => [t.locale, t.title, t.status])).toEqual([
      ['en', 'Rubrics in ten minutes', 'draft'],
      ['es', 'Rubrics in ten minutes (es)', 'draft'],
    ]);
    expect(world.translations).toHaveLength(1);
    expect(await world.deps.aiSpend.spentInMonth('2026-12')).toBe(60_000);
  });
});
