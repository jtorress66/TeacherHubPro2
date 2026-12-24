import {
  coachingFailed,
  err,
  jobTimeoutMs,
  newReflection,
  ok,
  planStandardCodes,
  redactNames,
  retryCoaching,
  setIdea,
  withCoaching,
  type GrowthGoalId,
  type IdeaState,
  type Job,
  type JobFailure,
  type LessonPlanId,
  type Reflection,
  type ReflectionAnswers,
  type ReflectionId,
  type Result,
  type User,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  CoachRequest,
  GrowthGoalRepository,
  IdGenerator,
  JobQueue,
  LessonPlanRepository,
  ReflectionCoach,
  ReflectionRepository,
  StudentRepository,
} from '@thp/ports';
import { schoolBook, type SchoolBookDeps } from '../standards/school-book.ts';
import { checkAiAccess } from '../accounts/ai-access.ts';
import type { UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';
import { coachJobKind, owned, schoolRoster, type AiAccessDeps } from './growth-access.ts';

interface ReflectionDeps {
  readonly reflections: ReflectionRepository;
  readonly clock: Clock;
}

/** A reflection waiting for coaching, and the job that asks the coach. */
export interface CoachingRequest {
  readonly reflection: Reflection;
  readonly job: Job;
}

interface CoachPayload {
  readonly reflectionId: ReflectionId;
}

/**
 * Coaching that never came back (its job timed out) shows as failed, so the teacher can ask
 * again instead of waiting forever.
 */
export const coachingAsOf = (reflection: Reflection, now: Date): Reflection =>
  reflection.coachingStatus === 'waiting' &&
  now.getTime() - reflection.updatedAt.getTime() > jobTimeoutMs
    ? coachingFailed(reflection, reflection.updatedAt)
    : reflection;

const enqueueCoaching = (deps: { readonly jobs: JobQueue }, reflection: Reflection) =>
  deps.jobs.enqueue({
    schoolId: reflection.schoolId,
    ownerId: reflection.ownerId,
    kind: coachJobKind,
    payload: { reflectionId: reflection.id } satisfies CoachPayload,
  });

/**
 * TeacherHubPro 2.0: a teacher reflects on a lesson (optionally one of their own plans and one of
 * their own goals) and the AI coach answers. Needs AI access; nothing is saved without it.
 */
export class WriteReflection {
  constructor(
    private readonly deps: ReflectionDeps &
      AiAccessDeps & {
        readonly growthGoals: GrowthGoalRepository;
        readonly lessonPlans: LessonPlanRepository;
        readonly ids: IdGenerator;
        readonly jobs: JobQueue;
      },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly answers: ReflectionAnswers;
    /** Blank for none. */
    readonly lessonPlanId: string;
    readonly goalId: string;
  }): Promise<Result<CoachingRequest, UseCaseError>> {
    const { actor } = input;
    let lessonPlanId: LessonPlanId | null = null;
    if (input.lessonPlanId !== '') {
      const plan = await this.deps.lessonPlans.findById(
        actor.schoolId,
        input.lessonPlanId as LessonPlanId,
      );
      const mine = owned(plan === null ? null : { ...plan, ownerId: plan.teacherId }, actor);
      if (!mine.ok) return mine;
      lessonPlanId = mine.value.id;
    }
    let goalId: GrowthGoalId | null = null;
    if (input.goalId !== '') {
      const goal = owned(
        await this.deps.growthGoals.findById(actor.schoolId, input.goalId as GrowthGoalId),
        actor,
      );
      if (!goal.ok) return goal;
      goalId = goal.value.id;
    }
    const reflection = newReflection(
      {
        id: this.deps.ids.next() as ReflectionId,
        schoolId: actor.schoolId,
        ownerId: actor.id,
        lessonPlanId,
        goalId,
        language: actor.language,
      },
      input.answers,
      this.deps.clock.now(),
    );
    if (!reflection.ok) return reflection;
    const access = await checkAiAccess(this.deps, actor);
    if (!access.ok) return access;
    await this.deps.reflections.save(reflection.value);
    return ok({
      reflection: reflection.value,
      job: await enqueueCoaching(this.deps, reflection.value),
    });
  }
}

/**
 * Asks the coach about one reflection. Every name on the school's rosters is taken out of the
 * teacher's answers first; the coach also reads the goal's focus and the lesson's subject, grade
 * and standards. A reply that cannot be used marks the coaching failed.
 */
export class ReflectionCoachHandler implements JobHandler {
  readonly kind = coachJobKind;

  constructor(
    private readonly deps: ReflectionDeps &
      SchoolBookDeps & {
        readonly reflectionCoach: ReflectionCoach;
        readonly growthGoals: GrowthGoalRepository;
        readonly lessonPlans: LessonPlanRepository;
        readonly classes: ClassRepository;
        readonly students: StudentRepository;
      },
  ) {}

  private async lesson(reflection: Reflection): Promise<CoachRequest['lesson']> {
    if (reflection.lessonPlanId === null) return null;
    const plan = await this.deps.lessonPlans.findById(reflection.schoolId, reflection.lessonPlanId);
    if (plan === null) return null;
    const cls =
      plan.classId === null
        ? null
        : await this.deps.classes.findById(reflection.schoolId, plan.classId);
    const { describe } = await schoolBook(this.deps, reflection.schoolId);
    return {
      subject: cls?.subject ?? null,
      grade: cls?.grade ?? null,
      standards: planStandardCodes(plan.body).map((code) => {
        const { description } = describe(code);
        return { code, description };
      }),
    };
  }

  async handle(
    job: Job,
  ): Promise<Result<{ readonly reflectionId: ReflectionId }, { readonly code: JobFailure }>> {
    const { reflectionId } = job.payload as CoachPayload;
    const reflection = await this.deps.reflections.findById(job.schoolId, reflectionId);
    if (reflection === null) return err({ code: 'failed' });
    const roster = await schoolRoster(this.deps, job.schoolId);
    const clean = (text: string) => redactNames(text, roster);
    const goal =
      reflection.goalId === null
        ? null
        : await this.deps.growthGoals.findById(job.schoolId, reflection.goalId);
    const coaching = await this.deps.reflectionCoach.coach({
      answers: {
        wentWell: clean(reflection.answers.wentWell),
        didnt: clean(reflection.answers.didnt),
        tryNext: clean(reflection.answers.tryNext),
      },
      focus: goal?.focus ?? null,
      lesson: await this.lesson(reflection),
      language: reflection.language,
    });
    const now = this.deps.clock.now();
    const coached = coaching.ok ? withCoaching(reflection, coaching.value, now) : null;
    if (coached?.ok !== true) {
      await this.deps.reflections.save(coachingFailed(reflection, now));
      return err({ code: coaching.ok ? 'invalid_output' : coaching.error.code });
    }
    await this.deps.reflections.save(coached.value);
    return ok({ reflectionId });
  }
}

interface ReflectionRef {
  readonly actor: User;
  readonly reflectionId: ReflectionId;
}

const findOwn = async (deps: ReflectionDeps, input: ReflectionRef) =>
  owned(await deps.reflections.findById(input.actor.schoolId, input.reflectionId), input.actor);

/** Asks the coach again after coaching failed (or never came back). */
export class RetryCoaching {
  constructor(private readonly deps: ReflectionDeps & AiAccessDeps & { readonly jobs: JobQueue }) {}

  async execute(input: ReflectionRef): Promise<Result<CoachingRequest, UseCaseError>> {
    const found = await findOwn(this.deps, input);
    if (!found.ok) return found;
    const now = this.deps.clock.now();
    const retried = retryCoaching(coachingAsOf(found.value, now), now);
    if (!retried.ok) return retried;
    const access = await checkAiAccess(this.deps, input.actor);
    if (!access.ok) return access;
    await this.deps.reflections.save(retried.value);
    return ok({ reflection: retried.value, job: await enqueueCoaching(this.deps, retried.value) });
  }
}

/** Saves one of the coach's strategies to "Try next", marks it tried, or takes it off. */
export class SetIdea {
  constructor(private readonly deps: ReflectionDeps) {}

  async execute(
    input: ReflectionRef & { readonly index: number; readonly state: IdeaState },
  ): Promise<Result<Reflection, UseCaseError>> {
    const found = await findOwn(this.deps, input);
    if (!found.ok) return found;
    const changed = setIdea(found.value, input.index, input.state, this.deps.clock.now());
    if (!changed.ok) return changed;
    await this.deps.reflections.save(changed.value);
    return changed;
  }
}

/** Deletes one of the teacher's reflections and its coaching. */
export class DeleteReflection {
  constructor(private readonly deps: Pick<ReflectionDeps, 'reflections'>) {}

  async execute(input: ReflectionRef): Promise<Result<true, UseCaseError>> {
    const found = owned(
      await this.deps.reflections.findById(input.actor.schoolId, input.reflectionId),
      input.actor,
    );
    if (!found.ok) return found;
    await this.deps.reflections.delete(input.actor.schoolId, found.value.id);
    return ok(true);
  }
}
