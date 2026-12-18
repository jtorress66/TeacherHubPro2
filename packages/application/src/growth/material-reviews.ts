import {
  err,
  invalid,
  mapOutlineText,
  newMaterialReview,
  ok,
  outlineWords,
  planOutline,
  redactNames,
  type Job,
  type JobFailure,
  type Language,
  type LessonPlanId,
  type MaterialReviewId,
  type Result,
  type User,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  IdGenerator,
  JobQueue,
  LessonPlanRepository,
  MaterialReviewer,
  MaterialReviewRepository,
  StudentRepository,
} from '@thp/ports';
import { checkAiAccess } from '../accounts/ai-access.ts';
import type { UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';
import { owned, reviewJobKind, schoolRoster, type AiAccessDeps } from './growth-access.ts';

interface ReviewPayload {
  readonly lessonPlanId: LessonPlanId;
  readonly language: Language;
}

/**
 * TeacherHubPro 2.0: a teacher asks the AI coach to review one of their own lesson plans against
 * a fixed checklist. A plan with nothing in it yet is refused before any AI use.
 */
export class RequestMaterialReview {
  constructor(
    private readonly deps: AiAccessDeps & {
      readonly lessonPlans: LessonPlanRepository;
      readonly jobs: JobQueue;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly lessonPlanId: string;
  }): Promise<Result<Job, UseCaseError>> {
    const { actor } = input;
    const plan = await this.deps.lessonPlans.findById(
      actor.schoolId,
      input.lessonPlanId as LessonPlanId,
    );
    const mine = owned(plan === null ? null : { ...plan, ownerId: plan.teacherId }, actor);
    if (!mine.ok) return mine;
    if (outlineWords(planOutline(mine.value)).trim() === '') return invalid('plan', 'required');
    const access = await checkAiAccess(this.deps, actor);
    if (!access.ok) return access;
    return ok(
      await this.deps.jobs.enqueue({
        schoolId: actor.schoolId,
        ownerId: actor.id,
        kind: reviewJobKind,
        payload: { lessonPlanId: mine.value.id, language: actor.language } satisfies ReviewPayload,
      }),
    );
  }
}

/**
 * Reviews the plan and keeps the review for its teacher. The reviewer reads the plan's teaching
 * content with every roster name taken out, and its class's subject and grade.
 */
export class MaterialReviewHandler implements JobHandler {
  readonly kind = reviewJobKind;

  constructor(
    private readonly deps: {
      readonly lessonPlans: LessonPlanRepository;
      readonly classes: ClassRepository;
      readonly students: StudentRepository;
      readonly materialReviews: MaterialReviewRepository;
      readonly materialReviewer: MaterialReviewer;
      readonly ids: IdGenerator;
      readonly clock: Clock;
    },
  ) {}

  async handle(
    job: Job,
  ): Promise<Result<{ readonly reviewId: MaterialReviewId }, { readonly code: JobFailure }>> {
    const payload = job.payload as ReviewPayload;
    const plan = await this.deps.lessonPlans.findById(job.schoolId, payload.lessonPlanId);
    if (plan?.teacherId !== job.ownerId) return err({ code: 'failed' });
    const roster = await schoolRoster(this.deps, job.schoolId);
    const cls =
      plan.classId === null ? null : await this.deps.classes.findById(job.schoolId, plan.classId);
    const content = await this.deps.materialReviewer.review({
      plan: mapOutlineText(planOutline(plan), (text) => redactNames(text, roster)),
      subject: cls?.subject ?? null,
      grade: cls?.grade ?? null,
      language: payload.language,
    });
    if (!content.ok) return content;
    const review = newMaterialReview(
      {
        id: this.deps.ids.next() as MaterialReviewId,
        schoolId: job.schoolId,
        ownerId: job.ownerId,
        lessonPlanId: plan.id,
        planTitle: plan.title ?? '',
        language: payload.language,
        createdAt: this.deps.clock.now(),
      },
      content.value,
    );
    if (!review.ok) return err({ code: 'invalid_output' });
    await this.deps.materialReviews.save(review.value);
    return ok({ reviewId: review.value.id });
  }
}

/** Deletes one of the teacher's reviews. */
export class DeleteMaterialReview {
  constructor(private readonly deps: { readonly materialReviews: MaterialReviewRepository }) {}

  async execute(input: {
    readonly actor: User;
    readonly reviewId: MaterialReviewId;
  }): Promise<Result<true, UseCaseError>> {
    const { actor } = input;
    const review = owned(
      await this.deps.materialReviews.findById(actor.schoolId, input.reviewId),
      actor,
    );
    if (!review.ok) return review;
    await this.deps.materialReviews.delete(actor.schoolId, review.value.id);
    return ok(true);
  }
}
