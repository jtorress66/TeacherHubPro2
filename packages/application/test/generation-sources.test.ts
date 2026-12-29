import { describe, expect, it } from 'vitest';
import {
  err,
  ok,
  sourcesJobKind,
  sourcesMonthlyAllowance,
  trialAiUses,
  type AiGeneration,
  type GenerationId,
  type Job,
  type JobId,
  type User,
} from '@thp/domain';
import {
  aSource,
  aSubscription,
  aUser,
  FakeSourceFinder,
  FixedClock,
  InMemoryAiGenerationRepository,
  InMemoryJobQueue,
  InMemorySourceStore,
  InMemoryCourseAiLedger,
  InMemorySubscriptionRepository,
  SequentialIdGenerator,
  someGenerationSources,
} from '@thp/testing';
import {
  GenerationSourcesHandler,
  GetGenerationSources,
  RequestGenerationSources,
} from '../src/index.ts';

const teacher = aUser({ id: 'teacher-1' as User['id'] });
const colleague = aUser({ id: 'teacher-2' as User['id'] });
const now = new Date('2026-12-07T12:00:00Z');

const generation = (overrides: Partial<AiGeneration> = {}): AiGeneration => ({
  id: 'gen-1' as GenerationId,
  schoolId: teacher.schoolId,
  teacherId: teacher.id,
  type: 'worksheet',
  subject: 'science',
  grade: '4',
  topic: 'Photosynthesis',
  language: 'en',
  content: '# Photosynthesis\n\n1. Plants make food from sunlight.',
  createdAt: now,
  ...overrides,
});

const setup = async (finder = new FakeSourceFinder()) => {
  const clock = new FixedClock(now);
  const deps = {
    clock,
    jobs: new InMemoryJobQueue(clock, new SequentialIdGenerator('job')),
    generations: new InMemoryAiGenerationRepository(),
    sourceStore: new InMemorySourceStore(),
    courseAi: new InMemoryCourseAiLedger(),
    sourceFinder: finder,
    subscriptions: new InMemorySubscriptionRepository(),
  };
  // The school's 7-day trial runs until 2026-12-10.
  await deps.subscriptions.save(aSubscription({ now: new Date('2026-12-03T12:00:00Z') }));
  await deps.generations.save(generation());
  await deps.generations.save(
    generation({ id: 'gen-2' as GenerationId, content: 'Another worksheet on the same topic.' }),
  );
  return deps;
};

const job = (generationId: string): Job => ({
  id: 'job-1' as JobId,
  schoolId: teacher.schoolId,
  ownerId: teacher.id,
  kind: sourcesJobKind,
  payload: { generationId },
  status: 'running',
  result: null,
  error: null,
  attempts: 1,
  createdAt: now,
  startedAt: now,
  finishedAt: null,
  progress: null,
});

const gen1 = 'gen-1' as GenerationId;

describe('RequestGenerationSources and GenerationSourcesHandler', () => {
  it('searches on request, keeps what it found, and counts it against the month', async () => {
    const finder = new FakeSourceFinder();
    const deps = await setup(finder);

    expect(
      await new RequestGenerationSources(deps).execute({ actor: teacher, generationId: gen1 }),
    ).toEqual({ ok: true, value: 'started' });
    expect(await deps.sourceStore.find(gen1)).toMatchObject({ status: 'finding' });

    expect(await new GenerationSourcesHandler(deps).handle(job('gen-1'))).toEqual({
      ok: true,
      value: { status: 'found' },
    });
    expect(await deps.sourceStore.find(gen1)).toMatchObject({
      status: 'found',
      sources: [aSource()],
      unconfirmed: ['Plants eat soil.'],
      fresh: true,
    });
    // Only the topic, subject, grade, language and the content itself are sent.
    expect(finder.requests).toEqual([
      {
        topic: 'Photosynthesis',
        subject: 'science',
        grade: '4',
        language: 'en',
        content: '# Photosynthesis\n\n1. Plants make food from sunlight.',
      },
    ]);
    const shown = await new GetGenerationSources(deps).execute({
      actor: teacher,
      generationId: gen1,
    });
    expect(shown.ok && shown.value.left).toBe(sourcesMonthlyAllowance - 1);
  });

  it('gives sources found before for the same topic at once, free, without a search', async () => {
    const finder = new FakeSourceFinder();
    const deps = await setup(finder);
    await new RequestGenerationSources(deps).execute({ actor: teacher, generationId: gen1 });
    await new GenerationSourcesHandler(deps).handle(job('gen-1'));

    const second = await new RequestGenerationSources(deps).execute({
      actor: teacher,
      generationId: 'gen-2' as GenerationId,
    });

    expect(second).toEqual({ ok: true, value: 'found' });
    expect(await deps.sourceStore.find('gen-2' as GenerationId)).toMatchObject({
      status: 'found',
      sources: [aSource()],
      unconfirmed: [],
      fresh: false,
    });
    expect(finder.requests).toHaveLength(1);
    // No new search was queued: only the first one's job.
    expect(await deps.jobs.countUnfinished(sourcesJobKind)).toBe(1);
  });

  it('says "running" while searching, "found" once done, and keeps others out', async () => {
    const deps = await setup();
    const request = new RequestGenerationSources(deps);
    await request.execute({ actor: teacher, generationId: gen1 });
    expect(await request.execute({ actor: teacher, generationId: gen1 })).toEqual({
      ok: true,
      value: 'running',
    });
    await new GenerationSourcesHandler(deps).handle(job('gen-1'));
    expect(await request.execute({ actor: teacher, generationId: gen1 })).toEqual({
      ok: true,
      value: 'found',
    });
    const notFound = { ok: false, error: { code: 'not_found' } };
    expect(await request.execute({ actor: colleague, generationId: gen1 })).toEqual(notFound);
    expect(
      await new GetGenerationSources(deps).execute({ actor: colleague, generationId: gen1 }),
    ).toEqual(notFound);
  });

  it('lets the teacher search again when a search found no trusted page', async () => {
    const deps = await setup(new FakeSourceFinder(ok({ sources: [], unconfirmed: [] })));
    const request = new RequestGenerationSources(deps);
    await request.execute({ actor: teacher, generationId: gen1 });
    await new GenerationSourcesHandler(deps).handle(job('gen-1'));
    expect(await deps.sourceStore.find(gen1)).toMatchObject({ status: 'found', sources: [] });

    expect(await request.execute({ actor: teacher, generationId: gen1 })).toEqual({
      ok: true,
      value: 'started',
    });
    expect(await deps.sourceStore.find(gen1)).toMatchObject({ status: 'finding' });
  });

  it('refuses a search, which costs money, once the school’s trial or plan has ended', async () => {
    const deps = await setup();
    deps.clock.advanceBy(4 * 24 * 60 * 60 * 1000);
    expect(
      await new RequestGenerationSources(deps).execute({ actor: teacher, generationId: gen1 }),
    ).toEqual({ ok: false, error: { code: 'subscription_required' } });
    expect(await deps.jobs.countUnfinished(sourcesJobKind)).toBe(0);
  });

  it('counts a new search as one trial AI use, and refuses it once the trial uses are spent', async () => {
    const deps = await setup();
    await new RequestGenerationSources(deps).execute({ actor: teacher, generationId: gen1 });
    expect((await deps.subscriptions.listBySchool(teacher.schoolId)).at(-1)?.trialAiUsed).toBe(1);

    const [trial] = await deps.subscriptions.listBySchool(teacher.schoolId);
    if (trial === undefined) throw new Error('no trial');
    await deps.subscriptions.save({ ...trial, trialAiUsed: trialAiUses });
    await deps.sourceStore.save(
      someGenerationSources({
        generationId: gen1,
        teacherId: teacher.id,
        status: 'found',
        sources: [],
      }),
    );
    expect(
      await new RequestGenerationSources(deps).execute({ actor: teacher, generationId: gen1 }),
    ).toEqual({ ok: false, error: { code: 'trial_ai_used_up' } });
    expect(await deps.jobs.countUnfinished(sourcesJobKind)).toBe(1);
  });

  it('refuses a new search once the month’s allowance is used', async () => {
    const deps = await setup();
    for (let i = 0; i < sourcesMonthlyAllowance; i++) {
      await deps.sourceStore.save(
        someGenerationSources({
          generationId: `old-${String(i)}` as GenerationId,
          teacherId: teacher.id,
          createdAt: now,
        }),
      );
    }
    expect(
      await new RequestGenerationSources(deps).execute({ actor: teacher, generationId: gen1 }),
    ).toEqual({ ok: false, error: { code: 'sources_limit' } });
  });

  it('keeps a failed search as failed, free, so it can be asked again', async () => {
    const deps = await setup(new FakeSourceFinder(err({ code: 'ai_unavailable' })));
    await new RequestGenerationSources(deps).execute({ actor: teacher, generationId: gen1 });
    expect(await new GenerationSourcesHandler(deps).handle(job('gen-1'))).toEqual({
      ok: true,
      value: { status: 'failed' },
    });
    expect(await deps.sourceStore.find(gen1)).toMatchObject({ status: 'failed', fresh: false });
    expect(
      await new RequestGenerationSources(deps).execute({ actor: teacher, generationId: gen1 }),
    ).toEqual({ ok: true, value: 'started' });
    expect(await new GenerationSourcesHandler(deps).handle(job('gone'))).toEqual({
      ok: false,
      error: { code: 'failed' },
    });
  });

  it('does not share an empty result with other teachers', async () => {
    const deps = await setup(
      new FakeSourceFinder({ ok: true, value: { sources: [], unconfirmed: [] } }),
    );
    await new RequestGenerationSources(deps).execute({ actor: teacher, generationId: gen1 });
    await new GenerationSourcesHandler(deps).handle(job('gen-1'));
    expect(
      await new RequestGenerationSources(deps).execute({
        actor: teacher,
        generationId: 'gen-2' as GenerationId,
      }),
    ).toEqual({ ok: true, value: 'started' });
  });
});
