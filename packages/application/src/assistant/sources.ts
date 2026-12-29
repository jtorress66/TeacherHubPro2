import {
  err,
  ok,
  sourceCacheKey,
  sourcesFindingTimeoutMs,
  sourcesJobKind,
  sourcesLeftThisMonth,
  type AiGeneration,
  type GenerationId,
  type GenerationSources,
  type Job,
  type JobFailure,
  type Result,
  type User,
  type UserId,
} from '@thp/domain';
import type {
  AiGenerationRepository,
  Clock,
  CourseAiLedger,
  GenerationSourcesRepository,
  JobQueue,
  SourceCache,
  SourceFinder,
  SubscriptionRepository,
} from '@thp/ports';
import { fail, type UseCaseError } from '../errors.ts';
import { checkPaidAccess, spendTrialAi } from '../accounts/ai-access.ts';
import type { JobHandler } from '../jobs/jobs.ts';
import { startOfMonth } from '../courses/course-ai-limits.ts';
import { findOwned } from './owned.ts';

// "Add sources (optional)" on a piece of AI Assistant content: sources found before for the same
// topic come at once and free; otherwise the worker searches trusted sites, within the teacher's
// monthly allowance of fresh searches.

/** Sources found for a topic are shared for this long. */
const cacheDays = 180;
const dayMs = 24 * 60 * 60 * 1000;

type SourceStore = GenerationSourcesRepository & SourceCache;

interface UsedDeps {
  readonly sourceStore: SourceStore;
  /** Searches for lessons of courses count in the same allowance. */
  readonly courseAi: Pick<CourseAiLedger, 'countSince'>;
}

/** The teacher's searches this month, for materials and for courses. */
async function usedThisMonth(deps: UsedDeps, teacherId: UserId, now: Date): Promise<number> {
  const since = startOfMonth(now);
  const [here, inCourses] = await Promise.all([
    deps.sourceStore.countFreshSince(teacherId, since),
    deps.courseAi.countSince(teacherId, 'sources', since),
  ]);
  return here + inCourses;
}

const cacheKeyOf = (generation: AiGeneration) => sourceCacheKey(generation);

/** "Add sources": at once from earlier searches, or queued for the worker. */
export class RequestGenerationSources {
  constructor(
    private readonly deps: {
      readonly generations: Pick<AiGenerationRepository, 'findById'>;
      readonly sourceStore: SourceStore;
      readonly courseAi: Pick<CourseAiLedger, 'countSince'>;
      readonly jobs: Pick<JobQueue, 'enqueue'>;
      readonly clock: Clock;
      readonly subscriptions: SubscriptionRepository;
    },
  ) {}

  async execute(input: {
    actor: User;
    generationId: GenerationId;
  }): Promise<Result<'found' | 'started' | 'running', UseCaseError>> {
    const { deps } = this;
    // A search costs money: only while the school's trial or plan runs.
    const paid = await checkPaidAccess(deps, input.actor);
    if (!paid.ok) return paid;
    const generation = await findOwned(deps.generations, input.actor, input.generationId);
    if (!generation.ok) return generation;
    const now = deps.clock.now();
    const existing = await deps.sourceStore.find(generation.value.id);
    // A search that found no trusted page may be tried again.
    if (existing?.status === 'found' && existing.sources.length > 0) return ok('found');
    const stillFinding =
      existing?.status === 'finding' &&
      now.getTime() - existing.createdAt.getTime() < sourcesFindingTimeoutMs;
    if (stillFinding) return ok('running');
    const record = (fields: Partial<GenerationSources>): GenerationSources => ({
      generationId: generation.value.id,
      schoolId: generation.value.schoolId,
      teacherId: generation.value.teacherId,
      status: 'finding',
      sources: [],
      unconfirmed: [],
      fresh: false,
      createdAt: now,
      ...fields,
    });
    const shared = await deps.sourceStore.get(
      cacheKeyOf(generation.value),
      new Date(now.getTime() - cacheDays * dayMs),
    );
    if (shared !== null && shared.length > 0) {
      await deps.sourceStore.save(record({ status: 'found', sources: shared }));
      return ok('found');
    }
    const used = await usedThisMonth(deps, input.actor.id, now);
    if (sourcesLeftThisMonth(used) === 0) return fail('sources_limit');
    const spent = await spendTrialAi(deps, input.actor);
    if (!spent.ok) return spent;
    await deps.sourceStore.save(record({}));
    await deps.jobs.enqueue({
      schoolId: input.actor.schoolId,
      ownerId: input.actor.id,
      kind: sourcesJobKind,
      payload: { generationId: generation.value.id },
    });
    return ok('started');
  }
}

const generationIdOf = (payload: unknown): GenerationId | null => {
  const id = (payload as { generationId?: unknown } | null)?.generationId;
  return typeof id === 'string' && id !== '' ? (id as GenerationId) : null;
};

/** The worker side: searches, keeps the sources, and shares them for the topic. */
export class GenerationSourcesHandler implements JobHandler {
  readonly kind = sourcesJobKind;

  constructor(
    private readonly deps: {
      readonly generations: Pick<AiGenerationRepository, 'findById'>;
      readonly sourceStore: SourceStore;
      readonly sourceFinder: SourceFinder;
      readonly clock: Clock;
    },
  ) {}

  async handle(
    job: Job,
  ): Promise<
    Result<{ readonly status: GenerationSources['status'] }, { readonly code: JobFailure }>
  > {
    const { deps } = this;
    const id = generationIdOf(job.payload);
    const generation = id === null ? null : await deps.generations.findById(job.schoolId, id);
    const record = generation === null ? null : await deps.sourceStore.find(generation.id);
    if (generation === null || record?.status !== 'finding') return err({ code: 'failed' });
    const found = await deps.sourceFinder.find({
      topic: generation.topic,
      subject: generation.subject,
      grade: generation.grade,
      language: generation.language,
      content: generation.content,
    });
    const now = deps.clock.now();
    if (!found.ok) {
      await deps.sourceStore.save({ ...record, status: 'failed' });
      return ok({ status: 'failed' });
    }
    await deps.sourceStore.save({
      ...record,
      status: 'found',
      sources: found.value.sources,
      unconfirmed: found.value.unconfirmed,
      fresh: true,
      createdAt: now,
    });
    if (found.value.sources.length > 0) {
      await deps.sourceStore.put(cacheKeyOf(generation), found.value.sources, now);
    }
    return ok({ status: 'found' });
  }
}

export interface GenerationSourcesView {
  readonly record: GenerationSources | null;
  /** Fresh searches the teacher has left this month. */
  readonly left: number;
}

/** What the content's page shows: its sources (or that they are being found) and what is left. */
export class GetGenerationSources {
  constructor(
    private readonly deps: {
      readonly generations: Pick<AiGenerationRepository, 'findById'>;
      readonly sourceStore: SourceStore;
      readonly courseAi: Pick<CourseAiLedger, 'countSince'>;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: {
    actor: User;
    generationId: GenerationId;
  }): Promise<Result<GenerationSourcesView, UseCaseError>> {
    const generation = await findOwned(this.deps.generations, input.actor, input.generationId);
    if (!generation.ok) return generation;
    const [record, used] = await Promise.all([
      this.deps.sourceStore.find(generation.value.id),
      usedThisMonth(this.deps, input.actor.id, this.deps.clock.now()),
    ]);
    return ok({ record, left: sourcesLeftThisMonth(used) });
  }
}
