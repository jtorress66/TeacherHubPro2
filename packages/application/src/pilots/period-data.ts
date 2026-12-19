import {
  followUpResults,
  instantIn,
  localDateIn,
  type ApprovalAction,
  type Class,
  type FollowUpResults,
  type LocalDate,
  type PilotClassData,
  type PilotData,
  type SchoolId,
  type SupportPlan,
} from '@thp/domain';
import type {
  ApprovalLogReader,
  AttendanceSessionRepository,
  SupportPlanRepository,
} from '@thp/ports';
import { loadClassEvidence, type ClassEvidenceDeps } from '../students/class-evidence.ts';

/** The most approvals read for one school's period. */
const maxApprovalsRead = 20_000;

export type PeriodDataDeps = ClassEvidenceDeps & {
  readonly supportPlans: SupportPlanRepository;
  readonly attendanceSessions: AttendanceSessionRepository;
  readonly auditLog: ApprovalLogReader;
};

/** A support plan with the day it was approved and its follow-up check's results, if linked. */
export interface PeriodPlan {
  readonly plan: SupportPlan;
  readonly approvedOn: LocalDate;
  readonly results: FollowUpResults | null;
}

export interface PeriodData {
  /** What pilot and impact measures read. */
  readonly data: PilotData;
  readonly plans: readonly PeriodPlan[];
}

/**
 * Everything a school's measures read, for the classes chosen, from the first day measured on:
 * each class's evidence, dated work and grades, registers and support plans, and the approvals
 * asked for (with chosen classes, only approved work that belongs to one of them).
 */
export async function loadPeriodData(
  deps: PeriodDataDeps,
  input: {
    readonly schoolId: SchoolId;
    readonly classes: readonly Class[];
    /** Whether every class in the school takes part, so approvals need no class. */
    readonly everyClass: boolean;
    readonly from: LocalDate;
    readonly to: LocalDate;
    readonly timeZone: string;
    readonly actions: readonly ApprovalAction[];
  },
): Promise<PeriodData> {
  const { from, to, timeZone } = input;
  const perClass = await Promise.all(
    input.classes.map(async (cls) => {
      const [evidence, work, attendance, plans] = await Promise.all([
        loadClassEvidence(deps, cls),
        deps.assignments.listByClass(cls.schoolId, cls.id),
        deps.attendanceSessions.listByClass(cls.schoolId, cls.id, { from, to }),
        deps.supportPlans.listByClass(cls.schoolId, cls.id),
      ]);
      const dated = work.filter((w) => w.dueDate !== null);
      const grades =
        dated.length === 0
          ? []
          : await deps.grades.listByAssignments(
              cls.schoolId,
              dated.map((w) => w.id),
            );
      const data: PilotClassData = {
        evidence,
        work: dated.map((w) => ({ id: w.id, dueDate: w.dueDate })),
        grades,
        attendance,
      };
      const periodPlans = plans.map((plan): PeriodPlan => {
        const check = evidence.assignments.find((a) => a.id === plan.followUpAssignmentId);
        return {
          plan,
          approvedOn: localDateIn(plan.approvedAt, timeZone),
          results: check === undefined ? null : followUpResults(plan, check, evidence),
        };
      });
      return { data, plans: periodPlans };
    }),
  );
  const ids = new Set<string>(input.classes.map((c) => c.id));
  const events = await deps.auditLog.listApprovals(
    input.schoolId,
    { actions: input.actions, from: instantIn(from, 0, 0, timeZone) },
    maxApprovalsRead,
  );
  const plans = perClass.flatMap((c) => c.plans);
  return {
    data: {
      classes: perClass.map((c) => c.data),
      plans: plans.map(({ plan, approvedOn }) => ({ approvedOn, outcome: plan.outcome })),
      approvals: events
        .filter((event) => input.everyClass || (event.classId !== null && ids.has(event.classId)))
        .map((event) => ({
          action: event.action,
          count: event.count,
          day: localDateIn(event.at, timeZone),
        })),
    },
    plans,
  };
}
