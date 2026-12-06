import { describe, expect, it } from 'vitest';
import {
  err,
  ok,
  snippetFixJobKind,
  type BlogPost,
  type BlogPostId,
  type BlogTranslation,
  type LocalDate,
  type SnippetCandidate,
  type User,
} from '@thp/domain';
import type { AiCostMeter, SnippetDraft, SnippetWriter } from '@thp/ports';
import {
  aSearchPerformance,
  aSiteAudit,
  anSeoReport,
  aUser,
  FixedClock,
  InMemoryAiSpendLedger,
  InMemoryBlogPostRepository,
  InMemoryJobQueue,
  InMemorySeoReportRepository,
  InMemorySiteAuditRepository,
  InMemorySnippetFixRepository,
  SequentialIdGenerator,
  unwrap,
} from '@thp/testing';
import {
  ApplySnippetFix,
  DismissSnippetFix,
  ListSnippetFixes,
  RequestSnippetFixes,
  ScheduleSnippetFixes,
  SnippetFixesHandler,
} from '../src/index.ts';

const owner = aUser({ id: 'owner' as User['id'], role: 'super_admin' });
const teacher = aUser({ role: 'teacher' });
const forbidden = { ok: false, error: { code: 'forbidden' } };
const site = 'https://teacherhubpro.com';
const now = new Date('2026-12-08T12:00:00Z');

const version = (overrides: Partial<BlogTranslation> = {}): BlogTranslation => ({
  locale: 'en',
  slug: 'plan-a-week',
  title: 'Planning',
  description:
    'A practical way to plan a full week of lessons in one sitting, with a checklist you can print.',
  body: 'Pick one goal for the week, then plan each day around it.',
  coverAlt: '',
  status: 'published',
  publishedAt: now,
  updatedAt: now,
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
  createdAt: now,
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

/** Drafts a fix for every post, charging the meter like a real model. */
class ScriptedWriter implements SnippetWriter {
  readonly asked: (readonly SnippetCandidate[])[] = [];
  constructor(
    private readonly meter: Meter,
    private readonly fails = false,
  ) {}

  write(request: { readonly candidates: readonly SnippetCandidate[] }) {
    this.asked.push(request.candidates);
    this.meter.total += 20_000;
    if (this.fails) return Promise.resolve(err({ code: 'ai_unavailable' as const }));
    return Promise.resolve(
      ok(
        request.candidates.map((c): SnippetDraft => ({
          postId: c.postId,
          locale: c.locale,
          title: 'How to plan a week of lessons around one clear goal',
          description:
            'Pick one goal for the week and plan each day around it, with a simple routine you can use on Monday.',
          why: 'Names the task teachers search for.',
        })),
      ),
    );
  }
}

const setup = async (options: { capCents?: number; fails?: boolean } = {}) => {
  const clock = new FixedClock(now);
  const meter = new Meter();
  const deps = {
    clock,
    ids: new SequentialIdGenerator('fix'),
    jobs: new InMemoryJobQueue(clock, new SequentialIdGenerator('job')),
    blogPosts: new InMemoryBlogPostRepository(),
    siteAudits: new InMemorySiteAuditRepository(),
    seoReports: new InMemorySeoReportRepository(),
    snippetFixes: new InMemorySnippetFixRepository(),
    aiSpend: new InMemoryAiSpendLedger(),
    capCents: options.capCents ?? 1000,
    meter,
    snippetWriter: new ScriptedWriter(meter, options.fails),
    userDirectory: { listByRole: () => Promise.resolve([owner]) },
  };
  await deps.blogPosts.save(
    aPost('p1', [
      version(),
      version({ locale: 'es', slug: 'planificar', title: 'Planificar la semana de clases' }),
    ]),
  );
  await deps.blogPosts.save(
    aPost('p2', [version({ slug: 'grading', title: 'Grading tips', status: 'draft' })]),
  );
  await deps.siteAudits.save(
    aSiteAudit({
      day: '2026-12-08' as LocalDate,
      pages: {
        ok: true,
        value: {
          checked: 4,
          issues: [
            {
              issue: 'short_title',
              urls: [`${site}/en/blog/plan-a-week`, `${site}/en/blog/grading`],
            },
          ],
        },
      },
    }),
  );
  await deps.seoReports.save(
    anSeoReport({
      result: {
        ok: true,
        value: aSearchPerformance({
          pages: [{ key: `${site}/es/blog/planificar`, clicks: 1, impressions: 200, position: 9 }],
        }),
      },
    }),
  );
  return deps;
};

const runJob = (deps: Awaited<ReturnType<typeof setup>>) => new SnippetFixesHandler(deps).handle();

describe('SnippetFixesHandler', () => {
  it('drafts fixes for the audit’s finds and pages Google shows but few click, as pending', async () => {
    const deps = await setup();

    expect(await runJob(deps)).toEqual({ ok: true, value: { drafted: 2 } });

    const pending = unwrap(await new ListSnippetFixes(deps).execute({ actor: owner })).fixes;
    expect(pending.map((f) => [f.postId, f.locale, f.reasons])).toEqual([
      ['p1', 'en', ['title_short']],
      ['p1', 'es', ['low_clicks']],
    ]);
    expect(pending[0]).toMatchObject({
      path: '/en/blog/plan-a-week',
      currentTitle: 'Planning',
      title: 'How to plan a week of lessons around one clear goal',
      status: 'pending',
      createdAt: now,
      decidedAt: null,
    });
    // What it cost is counted against the month's budget.
    expect(deps.aiSpend.entries).toEqual([
      { month: '2026-12', feature: 'seo', costMicros: 20_000, at: now },
    ]);
  });

  it('does not draft again for a post version waiting for a decision', async () => {
    const deps = await setup();
    await runJob(deps);

    expect(await runJob(deps)).toEqual({ ok: true, value: { drafted: 0 } });
    expect(deps.snippetWriter.asked).toHaveLength(1);
  });

  it('does not start when the month’s budget cannot pay for it', async () => {
    const deps = await setup({ capCents: 1 });

    expect(await runJob(deps)).toEqual({ ok: false, error: { code: 'over_budget' } });
    expect(deps.snippetWriter.asked).toEqual([]);
  });

  it('records what a failed run cost', async () => {
    const deps = await setup({ fails: true });

    expect(await runJob(deps)).toEqual({ ok: false, error: { code: 'ai_unavailable' } });
    expect(deps.aiSpend.entries.map((e) => e.costMicros)).toEqual([20_000]);
  });
});

describe('ScheduleSnippetFixes', () => {
  it('starts one run for each new audit, owned by a super admin', async () => {
    const deps = await setup();
    const schedule = new ScheduleSnippetFixes(deps);

    expect(await schedule.execute()).toBe('started');
    expect(await schedule.execute()).toBe('not_due');
    const job = await deps.jobs.claimNext([snippetFixJobKind]);
    expect(job).toMatchObject({ kind: snippetFixJobKind, ownerId: owner.id });
    expect(await deps.snippetFixes.lastRunAuditDay()).toBe('2026-12-08');
  });

  it('waits for an audit that read the pages', async () => {
    const deps = await setup();
    await deps.siteAudits.save(
      aSiteAudit({ day: '2026-12-09' as LocalDate, pages: { ok: false, error: 'unavailable' } }),
    );
    expect(await new ScheduleSnippetFixes(deps).execute()).toBe('not_due');
  });
});

describe('RequestSnippetFixes', () => {
  it('starts a run now for a super admin, once at a time, within the budget', async () => {
    const deps = await setup();
    const request = new RequestSnippetFixes(deps);

    expect(await request.execute({ actor: teacher })).toEqual(forbidden);
    expect(await request.execute({ actor: owner })).toEqual({ ok: true, value: 'started' });
    expect(await request.execute({ actor: owner })).toEqual({ ok: true, value: 'running' });
    const broke = await setup({ capCents: 1 });
    expect(await new RequestSnippetFixes(broke).execute({ actor: owner })).toEqual({
      ok: false,
      error: { code: 'over_budget' },
    });
  });
});

describe('ApplySnippetFix and DismissSnippetFix', () => {
  it('uses a draft: the post’s title and description change, its address does not', async () => {
    const deps = await setup();
    await runJob(deps);
    const [fix] = unwrap(await new ListSnippetFixes(deps).execute({ actor: owner })).fixes;
    if (fix === undefined) throw new Error('no fix');

    expect(await new ApplySnippetFix(deps).execute({ actor: teacher, fixId: fix.id })).toEqual(
      forbidden,
    );
    const applied = unwrap(
      await new ApplySnippetFix(deps).execute({ actor: owner, fixId: fix.id }),
    );

    expect(applied).toMatchObject({ status: 'applied', decidedAt: now });
    const post = await deps.blogPosts.findById('p1' as BlogPostId);
    const english = post?.translations.find((t) => t.locale === 'en');
    expect(english).toMatchObject({
      slug: 'plan-a-week',
      title: fix.title,
      description: fix.description,
      status: 'published',
      updatedAt: now,
    });
    expect(post?.translations.find((t) => t.locale === 'es')?.title).toBe(
      'Planificar la semana de clases',
    );
    // Decided once.
    expect(await new ApplySnippetFix(deps).execute({ actor: owner, fixId: fix.id })).toEqual({
      ok: false,
      error: { code: 'not_found' },
    });
  });

  it('dismisses a draft without touching the post, and holds that version for 30 days', async () => {
    const deps = await setup();
    await runJob(deps);
    const [, fix] = unwrap(await new ListSnippetFixes(deps).execute({ actor: owner })).fixes;
    if (fix === undefined) throw new Error('no fix');

    expect(await new DismissSnippetFix(deps).execute({ actor: teacher, fixId: fix.id })).toEqual(
      forbidden,
    );
    expect(
      unwrap(await new DismissSnippetFix(deps).execute({ actor: owner, fixId: fix.id })),
    ).toMatchObject({
      status: 'dismissed',
    });
    const post = await deps.blogPosts.findById('p1' as BlogPostId);
    expect(post?.translations.find((t) => t.locale === 'es')?.title).toBe(
      'Planificar la semana de clases',
    );
    expect(
      unwrap(await new ListSnippetFixes(deps).execute({ actor: owner })).fixes.map((f) => f.id),
    ).not.toContain(fix.id);
    expect(await deps.snippetFixes.holds(new Date('2026-11-08T12:00:00Z'))).toContainEqual({
      postId: 'p1',
      locale: 'es',
    });
  });

  it('only lists drafts for super admins, and says when a run is drafting', async () => {
    const deps = await setup();
    await new RequestSnippetFixes(deps).execute({ actor: owner });
    expect(unwrap(await new ListSnippetFixes(deps).execute({ actor: owner })).drafting).toBe(true);
    expect(await new ListSnippetFixes(deps).execute({ actor: teacher })).toEqual(forbidden);
  });
});
