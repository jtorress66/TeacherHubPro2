import {
  confirmAiGrade,
  err,
  gradeManually,
  gradingRequest,
  spellingNotCounted,
  ok,
  pendingOpenQuestions,
  recordAiFailure,
  recordAiScores,
  type Assignment,
  type AssignmentId,
  type ConfirmedSubmission,
  type GradeId,
  type Job,
  type JobFailure,
  type Language,
  type Result,
  type Student,
  type StudentId,
  type Submission,
  type SubmissionError,
  type SubmissionId,
} from '@thp/domain';
import type {
  ClassRepository,
  Clock,
  GradeRepository,
  IdGenerator,
  JobQueue,
  StudentRepository,
  SubmissionGrader,
  SubmissionRepository,
  SubscriptionRepository,
  AssignmentRepository,
  SchoolRepository,
  SampleSchoolRepository,
  StudentProfileRepository,
} from '@thp/ports';
import { checkAiAccess } from '../accounts/ai-access.ts';
import { consentGate, type ConsentGateDeps } from '../consents/consent-rules.ts';
import { recordApproval, type ApprovalLogDeps } from '../security/approvals.ts';
import { fail, submissionFailure, type UseCaseError } from '../errors.ts';
import type { JobHandler } from '../jobs/jobs.ts';
import {
  editableAssignment,
  managedAssignment,
  type AssignmentAccessDeps,
  type AssignmentRef,
} from './assignment-access.ts';

export const gradingJobKind = 'submission.ai_grade';

interface GradingPayload {
  readonly assignmentId: AssignmentId;
  readonly language: Language;
  /** Only these students' work, when the school's AI use depends on families; else everyone's. */
  readonly studentIds?: readonly StudentId[];
}

const byName = (a: Student, b: Student) =>
  a.lastName.localeCompare(b.lastName) || a.firstName.localeCompare(b.firstName);

/** A student, their submission (or none yet), and whether the AI may draft its grade. */
export interface SubmissionRow {
  readonly student: Student;
  readonly submission: Submission | null;
  readonly aiAllowed: boolean;
}

/** Every student in the class with their submission (or none yet), by name. */
export class ListSubmissions {
  constructor(
    private readonly deps: AssignmentAccessDeps &
      ConsentGateDeps & {
        readonly students: StudentRepository;
        readonly submissions: SubmissionRepository;
      },
  ) {}

  async execute(input: AssignmentRef): Promise<
    Result<
      {
        readonly assignment: Assignment;
        readonly rows: readonly SubmissionRow[];
      },
      UseCaseError
    >
  > {
    const found = await managedAssignment(this.deps, input);
    if (!found.ok) return found;
    const { cls, assignment } = found.value;
    const roster = await this.deps.students.listByClass(cls.schoolId, cls.id);
    const submissions = await this.deps.submissions.listByAssignment(cls.schoolId, assignment.id);
    const gate = await consentGate(this.deps, cls.schoolId);
    return ok({
      assignment,
      rows: [...roster].sort(byName).map((student) => ({
        student,
        submission: submissions.find((s) => s.studentId === student.id) ?? null,
        aiAllowed: gate.aiAllowedFor(student),
      })),
    });
  }
}

/**
 * Queues AI suggestions for the open answers still waiting. Needs AI access. Returns null when
 * nothing waits (objective questions are already scored, at no cost).
 */
export class RequestAiGrading {
  constructor(
    private readonly deps: AssignmentAccessDeps &
      ConsentGateDeps & {
        readonly students: StudentRepository;
        readonly submissions: SubmissionRepository;
        readonly jobs: JobQueue;
        readonly subscriptions: SubscriptionRepository;
        readonly schools: SchoolRepository;
        readonly sampleSchools: SampleSchoolRepository;
        readonly clock: Clock;
      },
  ) {}

  async execute(input: AssignmentRef): Promise<Result<Job | null, UseCaseError>> {
    const access = await checkAiAccess(this.deps, input.actor);
    if (!access.ok) return access;
    const found = await editableAssignment(this.deps, input);
    if (!found.ok) return found;
    const { assignment } = found.value;
    const waiting = (
      await this.deps.submissions.listByAssignment(assignment.schoolId, assignment.id)
    ).filter((s) => s.status === 'submitted' && pendingOpenQuestions(assignment, s).length > 0);
    if (waiting.length === 0) return ok(null);
    const gate = await consentGate(this.deps, assignment.schoolId);
    const payload: GradingPayload = { assignmentId: assignment.id, language: input.actor.language };
    if (gate.rules.aiUse !== 'off') {
      const roster = await this.deps.students.listByClass(assignment.schoolId, assignment.classId);
      const studentIds = roster
        .filter((student) => waiting.some((s) => s.studentId === student.id))
        .filter((student) => gate.aiAllowedFor(student))
        .map((student) => student.id);
      if (studentIds.length === 0) return fail('no_ai_permission');
      return ok(await this.enqueue(input, { ...payload, studentIds }));
    }
    return ok(await this.enqueue(input, payload));
  }

  private enqueue(input: AssignmentRef, payload: GradingPayload): Promise<Job> {
    return this.deps.jobs.enqueue({
      schoolId: input.actor.schoolId,
      ownerId: input.actor.id,
      kind: gradingJobKind,
      payload,
    });
  }
}

/**
 * Asks the grader about each waiting submission's open answers and stores its suggestions as a
 * draft. A failure is noted on the submission, which the teacher can still grade by hand.
 */
export class GradingHandler implements JobHandler {
  readonly kind = gradingJobKind;

  constructor(
    private readonly deps: {
      readonly assignments: AssignmentRepository;
      readonly submissions: SubmissionRepository;
      readonly classes: ClassRepository;
      readonly studentProfiles: StudentProfileRepository;
      readonly grader: SubmissionGrader;
    },
  ) {}

  async handle(
    job: Job,
  ): Promise<Result<{ graded: number; failed: number }, { readonly code: JobFailure }>> {
    const payload = job.payload as GradingPayload;
    const assignment = await this.deps.assignments.findById(job.schoolId, payload.assignmentId);
    if (assignment === null) return err({ code: 'failed' });
    const cls = await this.deps.classes.findById(job.schoolId, assignment.classId);
    const submissions = await this.deps.submissions.listByAssignment(job.schoolId, assignment.id);
    const profiles = await this.deps.studentProfiles.findByIds(
      job.schoolId,
      submissions.map((submission) => submission.studentId),
    );
    let graded = 0;
    let failed = 0;
    for (const submission of submissions) {
      if (
        submission.status !== 'submitted' ||
        pendingOpenQuestions(assignment, submission).length === 0 ||
        (payload.studentIds !== undefined && !payload.studentIds.includes(submission.studentId))
      ) {
        continue;
      }
      const request = gradingRequest(assignment, submission, {
        grade: cls?.grade ?? null,
        language: payload.language,
        spellingNotCounted: spellingNotCounted(
          profiles.find((profile) => profile.id === submission.studentId)?.supports ?? [],
        ),
      });
      const scores = await this.deps.grader.grade(request);
      const next: Result<Submission, SubmissionError> = scores.ok
        ? recordAiScores(assignment, submission, scores.value)
        : recordAiFailure(submission, scores.error.code);
      if (next.ok && scores.ok) graded += 1;
      else failed += 1;
      if (next.ok) await this.deps.submissions.save(next.value);
    }
    return graded === 0 && failed > 0 ? err({ code: 'ai_unavailable' }) : ok({ graded, failed });
  }
}

type DecisionDeps = AssignmentAccessDeps & {
  readonly submissions: SubmissionRepository;
  readonly grades: GradeRepository;
  readonly ids: IdGenerator;
};

interface Decided {
  /** The submission as it was before the decision. */
  readonly before: Submission;
  readonly after: Submission;
  readonly assignment: Assignment;
}

/** Records the teacher's decision as the student's one grade (replacing any earlier one). */
async function decide(
  deps: DecisionDeps,
  input: AssignmentRef & { readonly submissionId: SubmissionId },
  apply: (submission: Submission, gradeId: GradeId) => Result<ConfirmedSubmission, SubmissionError>,
): Promise<Result<Decided, UseCaseError>> {
  const found = await editableAssignment(deps, input);
  if (!found.ok) return found;
  const submission = await deps.submissions.findById(
    found.value.assignment.schoolId,
    input.submissionId,
  );
  if (submission?.assignmentId !== found.value.assignment.id) return fail('not_found');
  const earlier = await deps.grades.findFor(
    submission.schoolId,
    submission.studentId,
    submission.assignmentId,
  );
  const decided = apply(submission, earlier?.id ?? (deps.ids.next() as GradeId));
  if (!decided.ok) return submissionFailure(decided.error);
  await deps.grades.save(decided.value.grade);
  await deps.submissions.save(decided.value.submission);
  return ok({
    before: submission,
    after: decided.value.submission,
    assignment: found.value.assignment,
  });
}

interface Decision extends AssignmentRef {
  readonly submissionId: SubmissionId;
  readonly comment?: string | null;
}

/**
 * The teacher accepts the draft (code scores plus AI suggestions), optionally adjusting it. The
 * approval is logged with whether the suggested score was kept.
 */
export class ConfirmGrade {
  constructor(private readonly deps: DecisionDeps & ApprovalLogDeps) {}

  async execute(
    input: Decision & { readonly score?: number },
  ): Promise<Result<Submission, UseCaseError>> {
    const decided = await decide(this.deps, input, (submission, gradeId) =>
      confirmAiGrade(submission, {
        gradeId,
        teacherId: input.actor.id,
        comment: input.comment ?? null,
        ...(input.score === undefined ? {} : { score: input.score }),
      }),
    );
    if (!decided.ok) return decided;
    const { before, after, assignment } = decided.value;
    await recordApproval(this.deps, {
      actor: input.actor,
      action: 'ai_grade_approved',
      schoolId: after.schoolId,
      targetId: after.id,
      classId: assignment.classId,
      review: after.finalScore === before.aiDraft?.score ? 'kept' : 'changed',
    });
    return ok(after);
  }
}

/** The teacher grades directly, with or without a draft. */
export class GradeByHand {
  constructor(private readonly deps: DecisionDeps) {}

  async execute(
    input: Decision & { readonly score: number },
  ): Promise<Result<Submission, UseCaseError>> {
    const decided = await decide(this.deps, input, (submission, gradeId) =>
      gradeManually(submission, {
        gradeId,
        teacherId: input.actor.id,
        comment: input.comment ?? null,
        score: input.score,
      }),
    );
    return decided.ok ? ok(decided.value.after) : decided;
  }
}
