import {
  createDraftRequest,
  draftedPlan,
  err,
  ok,
  type ClassId,
  type DraftRequest,
  type DraftRequestInput,
  type DraftedPlan,
  type Job,
  type JobFailure,
  type JobId,
  type Language,
  type LocalDate,
  type LessonPlanDraft,
  type Result,
  type User,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  CurriculumGuideRepository,
  JobQueue,
  LessonPlanDrafter,
  SubscriptionRepository,
  SchoolRepository,
  SampleSchoolRepository,
} from '@thp/ports';
import { schoolBook, type SchoolBookDeps } from '../standards/school-book.ts';
import { checkAiAccess } from '../accounts/ai-access.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { curriculumFor } from '../curriculum/curriculum-for.ts';
import type { JobHandler } from '../jobs/jobs.ts';
import { checkClass } from './plan-access.ts';

export const draftJobKind = 'lesson_plan.draft';

/** What a draft job stores: the request it answered and the AI's draft. */
interface DraftJobResult {
  readonly start: string;
  readonly draft: LessonPlanDraft;
}

/**
 * Queues an AI draft of a lesson plan. Needs an active subscription or trial; the job holds only
 * what the plan needs, never student data.
 */
export class RequestLessonPlanDraft {
  constructor(
    private readonly deps: {
      readonly jobs: JobQueue;
      readonly subscriptions: SubscriptionRepository;
      readonly schools: SchoolRepository;
      readonly sampleSchools: SampleSchoolRepository;
      readonly classes: ClassRepository;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: { actor: User } & DraftRequestInput): Promise<Result<Job, UseCaseError>> {
    const { actor, ...details } = input;
    const access = await checkAiAccess(this.deps, actor);
    if (!access.ok) return access;
    const request = createDraftRequest(details);
    if (!request.ok) return request;
    const cls = await checkClass(this.deps.classes, actor, request.value.classId);
    if (!cls.ok) return cls;
    return ok(
      await this.deps.jobs.enqueue({
        schoolId: actor.schoolId,
        ownerId: actor.id,
        kind: draftJobKind,
        payload: request.value,
      }),
    );
  }
}

/** Runs a draft job through the lesson planner agent, with the school's guide when asked for. */
export class LessonPlanDraftHandler implements JobHandler {
  readonly kind = draftJobKind;

  constructor(
    private readonly deps: SchoolBookDeps & {
      readonly drafter: LessonPlanDrafter;
      readonly curriculumGuides: CurriculumGuideRepository;
    },
  ) {}

  async handle(job: Job): Promise<Result<DraftJobResult, { readonly code: JobFailure }>> {
    const request = createDraftRequest(job.payload as DraftRequestInput);
    if (!request.ok) return err({ code: 'failed' });
    const curriculum = await curriculumFor(this.deps.curriculumGuides, {
      ...request.value,
      schoolId: job.schoolId,
    });
    const book = await schoolBook(this.deps, job.schoolId);
    const draft = await this.deps.drafter.draft({ ...request.value, curriculum, book });
    if (!draft.ok) return draft;
    return ok({ start: request.value.start, draft: draft.value });
  }
}

/** A finished draft, with what the teacher asked for so the editor opens on it. */
export interface DraftToReview extends DraftedPlan {
  readonly language?: Language;
  readonly classId?: ClassId | null;
  readonly asked?: Pick<DraftRequest, 'standardsList' | 'standardsCourse' | 'subject' | 'grade'>;
}

/**
 * The content of a new plan from the actor's finished draft job, for the editor to show. The
 * teacher decides: nothing is saved until they save the plan.
 */
export class GetDraftedPlan {
  constructor(private readonly deps: SchoolBookDeps & { readonly jobs: JobQueue }) {}

  async execute(input: {
    actor: User;
    jobId: JobId;
  }): Promise<Result<DraftToReview, UseCaseError>> {
    const job = await this.deps.jobs.findForOwner(
      input.actor.schoolId,
      input.actor.id,
      input.jobId,
    );
    if (job?.kind !== draftJobKind || job.status !== 'completed') return fail('not_found');
    const { start, draft } = job.result as DraftJobResult;
    const request = createDraftRequest(job.payload as DraftRequestInput);
    const book = await schoolBook(this.deps, input.actor.schoolId);
    if (!request.ok) return ok(draftedPlan(draft, start as LocalDate, { book }));
    const { language, classId, standardsList, standardsCourse, subject, grade, topic } =
      request.value;
    const plan = draftedPlan(draft, start as LocalDate, {
      topic,
      grade,
      teacherName: input.actor.name,
      book,
    });
    return ok({
      ...plan,
      language,
      classId,
      asked: {
        standardsList,
        subject,
        grade,
        ...(standardsCourse === undefined ? {} : { standardsCourse }),
      },
    });
  }
}
