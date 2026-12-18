import {
  compareDates,
  followUpResults,
  instantIn,
  isReviewDue,
  linkFollowUp,
  localDateIn,
  ok,
  recordOutcome,
  timeSaved,
  weekStartOf,
  type Assignment,
  type AssignmentId,
  type AuditEventId,
  type ClassId,
  type FollowUpResults,
  type LocalDate,
  type Result,
  type SupportPlan,
  type SupportPlanId,
  type TimeSaved,
  type User,
} from '@thp/domain';
import type {
  ApprovalLogReader,
  AssignmentRepository,
  AuditLog,
  ClassRepository,
  Clock,
  GradeRepository,
  IdGenerator,
  StudentRepository,
  SubmissionRepository,
  SupportPlanRepository,
  RecordViewLog,
} from '@thp/ports';
import { findManagedClass } from '../classes/managed-class.ts';
import { noteViews } from '../privacy/record-views.ts';
import { fail, type UseCaseError } from '../errors.ts';
import { maxListedApprovals } from '../security/approvals.ts';

interface PlanDeps {
  readonly classes: ClassRepository;
  readonly supportPlans: SupportPlanRepository;
}

interface PlanInput {
  readonly actor: User;
  readonly classId: ClassId;
  readonly planId: SupportPlanId;
}

/** A plan of a class the actor manages; a plan of another class or school is not found. */
async function findClassPlan(
  deps: PlanDeps,
  input: PlanInput,
): Promise<Result<SupportPlan, UseCaseError>> {
  const cls = await findManagedClass(deps.classes, input.actor, input.classId);
  if (!cls.ok) return cls;
  const plan = await deps.supportPlans.findById(cls.value.schoolId, input.planId);
  return plan?.classId === cls.value.id ? ok(plan) : fail('not_found');
}

const testsStandard = (assignment: Assignment, code: string): boolean =>
  assignment.standards.includes(code) ||
  assignment.questions.some((q) => q.standards.includes(code));

/** Newest due date first; undated work last. */
const newestFirst = (a: Assignment, b: Assignment): number => {
  if (a.dueDate === b.dueDate) return 0;
  if (a.dueDate === null) return 1;
  if (b.dueDate === null) return -1;
  return compareDates(b.dueDate, a.dueDate);
};

/** One approved plan as its card shows it: its follow-up check and results, and the choices. */
export interface SupportPlanView {
  readonly plan: SupportPlan;
  readonly followUp: { readonly id: AssignmentId; readonly title: string } | null;
  readonly results: FollowUpResults | null;
  /** The plan's students' names, for the teacher's own page. */
  readonly names: Readonly<Record<string, string>>;
  /** The class's assignments on the plan's standard, newest first. */
  readonly choices: readonly { readonly id: AssignmentId; readonly title: string }[];
  readonly reviewDue: boolean;
}

/**
 * A class's approved plans, newest first, each with its before-and-after once a follow-up check
 * is linked: teacher-confirmed results only. For the class's teacher or a school admin.
 */
export class ListSupportPlans {
  constructor(
    private readonly deps: PlanDeps & {
      readonly students: StudentRepository;
      readonly assignments: AssignmentRepository;
      readonly grades: GradeRepository;
      readonly submissions: SubmissionRepository;
      readonly recordViews: RecordViewLog;
      readonly clock: Clock;
    },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly classId: ClassId;
    readonly timeZone: string;
  }): Promise<Result<readonly SupportPlanView[], UseCaseError>> {
    const cls = await findManagedClass(this.deps.classes, input.actor, input.classId);
    if (!cls.ok) return cls;
    const { schoolId, id } = cls.value;
    const plans = await this.deps.supportPlans.listByClass(schoolId, id);
    if (plans.length === 0) return ok([]);
    const planned = plans.flatMap((plan) => plan.students);
    await noteViews(this.deps, input.actor, cls.value, planned, 'support_plans');
    const [roster, assignments] = await Promise.all([
      this.deps.students.listByClass(schoolId, id),
      this.deps.assignments.listByClass(schoolId, id),
    ]);
    const names = new Map<string, string>(
      roster.map((s) => [s.id, `${s.firstName} ${s.lastName}`]),
    );
    const today: LocalDate = localDateIn(this.deps.clock.now(), input.timeZone);
    return ok(
      await Promise.all(
        plans.map(async (plan): Promise<SupportPlanView> => {
          const check = assignments.find((a) => a.id === plan.followUpAssignmentId) ?? null;
          const [grades, submissions] =
            check === null
              ? [[], []]
              : await Promise.all([
                  this.deps.grades.listByAssignments(schoolId, [check.id]),
                  this.deps.submissions.listByAssignment(schoolId, check.id),
                ]);
          return {
            plan,
            followUp: check === null ? null : { id: check.id, title: check.title },
            results: check === null ? null : followUpResults(plan, check, { grades, submissions }),
            names: Object.fromEntries(
              plan.students.flatMap((s) => {
                const name = names.get(s);
                return name === undefined ? [] : [[s, name]];
              }),
            ),
            choices: assignments
              .filter((a) => testsStandard(a, plan.standard))
              .sort(newestFirst)
              .map((a) => ({ id: a.id, title: a.title })),
            reviewDue: isReviewDue(plan, today),
          };
        }),
      ),
    );
  }
}

/** Links (or, with null, unlinks) the class's assignment that checks whether a plan worked. */
export class LinkFollowUpCheck {
  constructor(private readonly deps: PlanDeps & { readonly assignments: AssignmentRepository }) {}

  async execute(
    input: PlanInput & { readonly assignmentId: AssignmentId | null },
  ): Promise<Result<SupportPlan, UseCaseError>> {
    const plan = await findClassPlan(this.deps, input);
    if (!plan.ok) return plan;
    if (input.assignmentId !== null) {
      const check = await this.deps.assignments.findById(plan.value.schoolId, input.assignmentId);
      if (check?.classId !== plan.value.classId || !testsStandard(check, plan.value.standard)) {
        return fail('not_found');
      }
    }
    const linked = linkFollowUp(plan.value, input.assignmentId);
    await this.deps.supportPlans.save(linked);
    return ok(linked);
  }
}

/** Saves the teacher's verdict on a plan, and notes it in the school's activity log. */
export class RecordSupportOutcome {
  constructor(
    private readonly deps: PlanDeps & {
      readonly auditLog: AuditLog;
      readonly ids: IdGenerator;
      readonly clock: Clock;
    },
  ) {}

  async execute(
    input: PlanInput & { readonly outcome: string; readonly note: string },
  ): Promise<Result<SupportPlan, UseCaseError>> {
    const plan = await findClassPlan(this.deps, input);
    if (!plan.ok) return plan;
    const now = this.deps.clock.now();
    const recorded = recordOutcome(plan.value, input.outcome, input.note, now);
    if (!recorded.ok) return recorded;
    await this.deps.supportPlans.save(recorded.value);
    await this.deps.auditLog.record({
      id: this.deps.ids.next() as AuditEventId,
      schoolId: plan.value.schoolId,
      actorId: input.actor.id,
      action: 'support_plan_outcome_recorded',
      targetId: plan.value.id,
      at: now,
      review: null,
      count: null,
      classId: plan.value.classId,
    });
    return recorded;
  }
}

/**
 * The teacher's estimated time saved this week (from Monday, in their time zone): their own
 * approved AI work, at the stated minutes per item. An estimate, shown with its method.
 */
export class GetTimeSaved {
  constructor(
    private readonly deps: { readonly auditLog: ApprovalLogReader; readonly clock: Clock },
  ) {}

  async execute(input: {
    readonly actor: User;
    readonly timeZone: string;
  }): Promise<Result<TimeSaved & { readonly weekStart: LocalDate }, UseCaseError>> {
    const weekStart = weekStartOf(localDateIn(this.deps.clock.now(), input.timeZone));
    const events = await this.deps.auditLog.listApprovals(
      input.actor.schoolId,
      { actorId: input.actor.id, from: instantIn(weekStart, 0, 0, input.timeZone) },
      maxListedApprovals,
    );
    return ok({ weekStart, ...timeSaved(events) });
  }
}
