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

const resourceTopics: BlogTopic[] = [
  { title: 'Parent conference checklist', angle: 'Printable.', category: 'families' },
];
const resourceDrafted: BlogDraftText = {
  title: 'Parent conference checklist',
  description: 'A printable checklist to prepare, run and follow up a parent-teacher conference.',
  body: `## The checklist\n\n${'☐ A step to check. '.repeat(40)}`,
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
  const resourceSuggester: BlogTopicSuggester = { suggest: () => charge(resourceTopics) };
  const resourceWriter: BlogPostWriter = { write: () => charge(resourceDrafted) };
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
    autoResource: new BlogAutoPostHandler(deps, {
      kind: 'resource',
      topics: resourceSuggester,
      writer: resourceWriter,
    }),
  };
};

const planForm = {
  enabled: true,
  days: ['Mon', 'Tue', 'Thu', 'Fri'],
  resourceDays: [] as string[],
  hour: '7',
  language: 'en',
  translateTo: ['es'],
};

/** A finished English draft (and a short Spanish one) ready to approve. */
async function readyPost(
  world: ReturnType<typeof setup>,
  id = 'p1',
  origin: BlogPost['origin'] = 'assistant',
  kind: BlogPost['kind'] = 'article',
) {
  const post = aBlogPost({
    id: id as BlogPostId,
    origin,
    kind,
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

  it('gives a free resource the next resource day, whatever slots the posts have', async () => {
    const world = setup();
    unwrap(
      await world.savePlan.execute({ actor: owner, form: { ...planForm, resourceDays: ['Thu'] } }),
    );
    await readyPost(world, 'post');
    await readyPost(world, 'checklist', 'assistant', 'resource');
    await readyPost(world, 'template', 'assistant', 'resource');
    const slot = async (id: string) =>
      unwrap(await world.schedule.execute({ actor: owner, postId: id as BlogPostId, locale: 'en' }))
        .scheduledFor;
    expect(await slot('post')).toEqual(thursdaySeven);
    expect(await slot('checklist')).toEqual(thursdaySeven);
    expect(await slot('template')).toEqual(new Date('2026-12-10T11:00:00Z'));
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

  it('keeps the day’s fill, and a request for one, until there is a super admin to write as', async () => {
    const world = setup();
    unwrap(await world.savePlan.execute({ actor: owner, form: planForm }));
    unwrap(await world.requestFill.execute({ actor: owner }));
    world.deps.userDirectory = { listByRole: () => Promise.resolve([]) };
    expect(await world.fill.execute()).toEqual({ started: 0 });
    world.deps.userDirectory = { listByRole: () => Promise.resolve([owner]) };
    expect(await world.fill.execute()).toEqual({ started: 4 });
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

  it('keeps a week of free resources ready too, after the posts, each job naming its kind', async () => {
    const world = setup();
    unwrap(
      await world.savePlan.execute({
        actor: owner,
        form: { ...planForm, days: ['Mon'], resourceDays: ['Mon', 'Wed', 'Fri'] },
      }),
    );
    await readyPost(world, 'waiting-resource', 'assistant', 'resource');
    await readyPost(world, 'waiting-post', 'assistant', 'article');
    expect(await world.fill.execute()).toEqual({ started: 2 });
    expect(world.deps.jobs.all().map((job) => job.kind)).toEqual([
      'blog.resource',
      'blog.resource',
    ]);
  });

  it('starts posts before resources when the budget is short', async () => {
    // 60 cents left: two automatic drafts of up to 28 cents each.
    const world = setup({ capCents: 60 });
    unwrap(
      await world.savePlan.execute({
        actor: owner,
        form: { ...planForm, days: ['Mon'], resourceDays: ['Mon', 'Wed'] },
      }),
    );
    expect(await world.fill.execute()).toEqual({ started: 2 });
    expect(world.deps.jobs.all().map((job) => job.kind)).toEqual(['blog.auto', 'blog.resource']);
  });

  it('writes a free resource with the resource writer, saved as a resource', async () => {
    const world = setup();
    unwrap(
      await world.savePlan.execute({
        actor: owner,
        form: { ...planForm, days: ['Mon'], resourceDays: ['Mon'] },
      }),
    );
    await world.fill.execute();
    const job = world.deps.jobs.all().find((j) => j.kind === world.autoResource.kind);
    if (job === undefined) throw new Error('no resource job');
    const done = unwrap(await world.autoResource.handle(job));
    const post = await world.deps.blogPosts.findById(done.postId);
    expect(post).toMatchObject({ kind: 'resource', category: 'families', origin: 'assistant' });
    expect(post?.translations.map((t) => [t.locale, t.title])).toEqual([
      ['en', 'Parent conference checklist'],
      ['es', 'Parent conference checklist (es)'],
    ]);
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
      kind: 'article',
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
