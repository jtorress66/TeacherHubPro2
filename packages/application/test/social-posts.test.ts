import { describe, expect, it } from 'vitest';
import {
  err,
  ok,
  socialJobKind,
  type BlogPost,
  type BlogPostId,
  type BlogTranslation,
  type LocalDate,
  type SocialSource,
  type User,
} from '@thp/domain';
import type { AiCostMeter, SocialDraft, SocialWriter } from '@thp/ports';
import {
  aSocialPost,
  aUser,
  FixedClock,
  InMemoryAiSpendLedger,
  InMemoryBlogPostRepository,
  InMemoryJobQueue,
  InMemorySocialPostRepository,
  SequentialIdGenerator,
} from '@thp/testing';
import {
  DecideSocialPost,
  ListSocialPosts,
  RequestSocialPosts,
  ScheduleSocialPosts,
  SocialPostsHandler,
} from '../src/index.ts';

const owner = aUser({ id: 'owner' as User['id'], role: 'super_admin' });
const teacher = aUser({ role: 'teacher' });
const forbidden = { ok: false, error: { code: 'forbidden' } };
const monday = new Date('2026-12-07T13:00:00Z'); // 9:00 in Puerto Rico

const version = (overrides: Partial<BlogTranslation> = {}): BlogTranslation => ({
  locale: 'en',
  slug: 'plan-a-week',
  title: 'Plan a week of lessons around one goal',
  description: 'A practical way to plan a full week of lessons in one sitting.',
  body: 'Pick one goal for the week, then plan each day around it.',
  coverAlt: '',
  status: 'published',
  publishedAt: new Date('2026-12-05T12:00:00Z'),
  updatedAt: new Date('2026-12-05T12:00:00Z'),
  ...overrides,
});

const aPost = (id: string, translations: readonly BlogTranslation[]): BlogPost => ({
  id: id as BlogPostId,
  kind: 'article',
  category: 'lesson-planning',
  origin: 'editor',
  scheduledFor: null,
  coverKey: null,
  imageCredit: '',
  author: 'Juan',
  createdAt: new Date('2026-12-01T00:00:00Z'),
  translations,
});

class Meter implements AiCostMeter {
  total = 0;
  start() {
    this.total = 0;
  }
  spentMicros() {
    return this.total;
  }
}

/** Drafts both posts for every source, charging the meter like a real model. */
class ScriptedWriter implements SocialWriter {
  readonly asked: (readonly SocialSource[])[] = [];
  constructor(
    private readonly meter: Meter,
    private readonly fails = false,
  ) {}

  write(request: { readonly sources: readonly SocialSource[] }) {
    this.asked.push(request.sources);
    this.meter.total += 15_000;
    if (this.fails) return Promise.resolve(err({ code: 'ai_unavailable' as const }));
    return Promise.resolve(
      ok(
        request.sources.flatMap((s): SocialDraft[] => [
          { postId: s.postId, locale: s.locale, channel: 'linkedin', text: `LinkedIn ${s.title}` },
          { postId: s.postId, locale: s.locale, channel: 'youtube', text: `YouTube ${s.title}` },
        ]),
      ),
    );
  }
}

const setup = async (options: { capCents?: number; fails?: boolean; now?: Date } = {}) => {
  const clock = new FixedClock(options.now ?? monday);
  const meter = new Meter();
  const deps = {
    clock,
    ids: new SequentialIdGenerator('social'),
    jobs: new InMemoryJobQueue(clock, new SequentialIdGenerator('job')),
    blogPosts: new InMemoryBlogPostRepository(),
    socialPosts: new InMemorySocialPostRepository(),
    aiSpend: new InMemoryAiSpendLedger(),
    capCents: options.capCents ?? 1000,
    meter,
    socialWriter: new ScriptedWriter(meter, options.fails),
    userDirectory: { listByRole: () => Promise.resolve([owner]) },
  };
  await deps.blogPosts.save(
    aPost('p1', [
      version(),
      version({ locale: 'es', slug: 'planificar', title: 'Planificar la semana' }),
    ]),
  );
  return deps;
};

describe('SocialPostsHandler', () => {
  it('drafts a LinkedIn and a YouTube post per language for the week’s posts, as pending', async () => {
    const deps = await setup();

    expect(await new SocialPostsHandler(deps).handle()).toEqual({
      ok: true,
      value: { drafted: 4 },
    });

    const listed = await deps.socialPosts.listRecent(10);
    expect(listed.map((p) => `${p.channel}/${p.locale}/${p.status}`)).toEqual([
      'linkedin/en/pending',
      'linkedin/es/pending',
      'youtube/en/pending',
      'youtube/es/pending',
    ]);
    expect(listed[0]).toMatchObject({ week: '2026-12-07', path: '/en/blog/plan-a-week' });
    expect(await deps.aiSpend.spentInMonth('2026-12')).toBe(15_000);
  });

  it('asks nothing when there is nothing to share, or the budget is spent', async () => {
    const empty = await setup();
    await empty.socialPosts.saveAll([aSocialPost({ postId: 'p1' as BlogPostId })]);
    await empty.blogPosts.save(
      aPost('p1', [version({ publishedAt: new Date('2026-10-01T00:00:00Z') })]),
    );
    expect(await new SocialPostsHandler(empty).handle()).toEqual({
      ok: true,
      value: { drafted: 0 },
    });

    const broke = await setup({ capCents: 0 });
    expect(await new SocialPostsHandler(broke).handle()).toEqual({
      ok: false,
      error: { code: 'over_budget' },
    });
  });

  it('records the cost even when the AI fails', async () => {
    const deps = await setup({ fails: true });
    expect(await new SocialPostsHandler(deps).handle()).toEqual({
      ok: false,
      error: { code: 'ai_unavailable' },
    });
    expect(await deps.aiSpend.spentInMonth('2026-12')).toBe(15_000);
  });
});

describe('ScheduleSocialPosts', () => {
  it('starts one run a week from Monday 8:00, owned by a super admin', async () => {
    const deps = await setup();
    const schedule = new ScheduleSocialPosts(deps);
    expect(await schedule.execute()).toBe('started');
    expect(await schedule.execute()).toBe('not_due');
    expect(await deps.jobs.countUnfinished(socialJobKind)).toBe(1);
    expect(await deps.socialPosts.lastRunWeek()).toBe('2026-12-07');
  });

  it('waits until Monday 8:00 in Puerto Rico', async () => {
    const deps = await setup({ now: new Date('2026-12-07T11:00:00Z') });
    expect(await new ScheduleSocialPosts(deps).execute()).toBe('not_due');
  });
});

describe('RequestSocialPosts', () => {
  it('"Draft now" queues a run for super admins, once at a time, within the budget', async () => {
    const deps = await setup();
    const request = new RequestSocialPosts(deps);
    expect(await request.execute({ actor: owner })).toEqual({ ok: true, value: 'started' });
    expect(await request.execute({ actor: owner })).toEqual({ ok: true, value: 'running' });
    expect(await request.execute({ actor: teacher })).toEqual(forbidden);
    const broke = await setup({ capCents: 0 });
    expect(await new RequestSocialPosts(broke).execute({ actor: owner })).toEqual({
      ok: false,
      error: { code: 'over_budget' },
    });
  });
});

describe('ListSocialPosts and DecideSocialPost', () => {
  it('lists the drafts for super admins and marks one posted or dismissed', async () => {
    const deps = await setup();
    await deps.socialPosts.saveAll([
      aSocialPost({ id: 'a' }),
      aSocialPost({ id: 'b', channel: 'youtube', week: '2026-12-07' as LocalDate }),
    ]);
    const listed = await new ListSocialPosts(deps).execute({ actor: owner });
    expect(listed.ok && listed.value.posts.map((p) => p.id)).toEqual(['a', 'b']);
    expect(listed.ok && listed.value.drafting).toBe(false);
    expect(await new ListSocialPosts(deps).execute({ actor: teacher })).toEqual(forbidden);

    const decide = new DecideSocialPost(deps);
    const posted = await decide.execute({ actor: owner, id: 'a', decision: 'posted' });
    expect(posted.ok && posted.value).toMatchObject({ status: 'posted', decidedAt: monday });
    const dismissed = await decide.execute({ actor: owner, id: 'b', decision: 'dismissed' });
    expect(dismissed.ok && dismissed.value.status).toBe('dismissed');
    expect(await decide.execute({ actor: owner, id: 'a', decision: 'dismissed' })).toEqual({
      ok: false,
      error: { code: 'not_found' },
    });
    expect(await decide.execute({ actor: teacher, id: 'b', decision: 'posted' })).toEqual(
      forbidden,
    );
  });
});
