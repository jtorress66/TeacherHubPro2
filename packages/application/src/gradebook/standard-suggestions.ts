import {
  currentSuggestions,
  ok,
  questionForStandards,
  tagQuestions,
  type Assignment,
  type AssignmentId,
  type ClassId,
  type Job,
  type JobFailure,
  type JobId,
  type QuestionSuggestion,
  type Result,
  type User,
} from '@thp/domain';
import type {
  AssignmentRepository,
  ClassRepository,
  Clock,
  JobQueue,
  SampleSchoolRepository,
  SchoolRepository,
  StandardsSuggester,
  SubscriptionRepository,
} from '@thp/ports';
import { schoolBook, type SchoolBookDeps } from '../standards/school-book.ts';
import { checkAiAccess } from '../accounts/ai-access.ts';
import { findManagedClass } from '../classes/managed-class.ts';
import { fail, type UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';
import { recordApproval, type ApprovalLogDeps } from '../security/approvals.ts';
import type { AssignmentInput } from './assignments.ts';
import { findClassAssignment } from './assignments.ts';
import { findEditableClass } from './gradebook-access.ts';

export const standardSuggestionsJobKind = 'assignment.standards';

interface SuggestionsPayload {
  readonly classId: ClassId;
  readonly assignmentId: AssignmentId;
}

interface SuggestionsResult extends SuggestionsPayload {
  readonly suggestions: readonly QuestionSuggestion[];
}

interface AssignmentDeps {
  readonly classes: ClassRepository;
  readonly assignments: AssignmentRepository;
}

/**
 * Asks the AI which of an assignment's own standards each question tests. For the class's
 * teacher (or a school admin); needs AI access, standards on the assignment and questions.
 */
export class RequestStandardSuggestions {
  constructor(
    private readonly deps: AssignmentDeps & {
      readonly jobs: JobQueue;
      readonly subscriptions: SubscriptionRepository;
      readonly schools: SchoolRepository;
      readonly sampleSchools: SampleSchoolRepository;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: AssignmentInput): Promise<Result<Job, UseCaseError>> {
    const cls = await findEditableClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const found = await findClassAssignment(this.deps.assignments, cls.value, input.assignmentId);
    if (!found.ok) return found;
    if (found.value.standards.length === 0) return fail('no_standards');
    if (found.value.questions.length === 0) return fail('no_questions');
    const access = await checkAiAccess(this.deps, input.actor);
    if (!access.ok) return access;
    const payload: SuggestionsPayload = { classId: cls.value.id, assignmentId: found.value.id };
    return ok(
      await this.deps.jobs.enqueue({
        schoolId: input.actor.schoolId,
        ownerId: input.actor.id,
        kind: standardSuggestionsJobKind,
        payload,
      }),
    );
  }
}

/**
 * Drafts the suggestions from the assignment as it is when the job runs. The AI is sent the
 * title, the standards with their descriptions, and each question's prompt, type and choices:
 * never answers, model answers, students or the class.
 */
export class StandardSuggestionsHandler implements JobHandler {
  readonly kind = standardSuggestionsJobKind;

  constructor(
    private readonly deps: SchoolBookDeps & {
      readonly assignments: AssignmentRepository;
      readonly standardsSuggester: StandardsSuggester;
    },
  ) {}

  async handle(job: Job): Promise<Result<SuggestionsResult, { readonly code: JobFailure }>> {
    const { classId, assignmentId } = job.payload as SuggestionsPayload;
    const assignment = await this.deps.assignments.findById(job.schoolId, assignmentId);
    if (assignment === null || assignment.standards.length === 0) {
      return { ok: false, error: { code: 'failed' } };
    }
    const { describe } = await schoolBook(this.deps, job.schoolId);
    const suggestions = await this.deps.standardsSuggester.suggest({
      title: assignment.title,
      standards: assignment.standards.map((code) => ({
        code,
        description: describe(code).description,
      })),
      questions: assignment.questions.map(questionForStandards),
    });
    if (!suggestions.ok) return suggestions;
    return ok({ classId, assignmentId, suggestions: suggestions.value });
  }
}

/** The finished draft, as it still applies to the assignment. */
export interface StandardSuggestions {
  readonly classId: ClassId;
  readonly assignment: Assignment;
  readonly suggestions: readonly QuestionSuggestion[];
}

/** Opens the AI's draft for the teacher who asked; anyone else finds nothing. */
export class GetStandardSuggestions {
  constructor(private readonly deps: AssignmentDeps & { readonly jobs: JobQueue }) {}

  async execute(input: {
    readonly actor: User;
    readonly jobId: JobId;
  }): Promise<Result<StandardSuggestions, UseCaseError>> {
    const job = await this.deps.jobs.findForOwner(
      input.actor.schoolId,
      input.actor.id,
      input.jobId,
    );
    if (job?.kind !== standardSuggestionsJobKind || job.status !== 'completed') {
      return fail('not_found');
    }
    const result = job.result as SuggestionsResult;
    const cls = await findManagedClass(this.deps.classes, input.actor, result.classId);
    if (!cls.ok) return fail('not_found');
    const found = await findClassAssignment(this.deps.assignments, cls.value, result.assignmentId);
    if (!found.ok) return fail('not_found');
    return ok({
      classId: cls.value.id,
      assignment: found.value,
      suggestions: currentSuggestions(found.value, result.suggestions),
    });
  }
}

/**
 * Saves the standards the teacher approved from the AI's draft, then logs the approval with how
 * many questions were tagged. The teacher may change any suggestion before approving.
 */
export class ApproveStandardSuggestions {
  constructor(private readonly deps: AssignmentDeps & ApprovalLogDeps) {}

  async execute(
    input: AssignmentInput & { readonly tags: Readonly<Record<string, readonly string[]>> },
  ): Promise<Result<Assignment, UseCaseError>> {
    const cls = await findEditableClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const found = await findClassAssignment(this.deps.assignments, cls.value, input.assignmentId);
    if (!found.ok) return found;
    const tagged = tagQuestions(found.value, input.tags);
    if (!tagged.ok) return tagged;
    await this.deps.assignments.save(tagged.value);
    await recordApproval(this.deps, {
      actor: input.actor,
      action: 'ai_standards_approved',
      schoolId: cls.value.schoolId,
      targetId: found.value.id,
      classId: cls.value.id,
      count: Object.values(input.tags).filter((codes) => codes.length > 0).length,
    });
    return tagged;
  }
}
