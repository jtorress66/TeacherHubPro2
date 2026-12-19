import { attendanceRate, attendanceSummary } from '../attendance/attendance-calculations.ts';
import type { AttendanceSession, AttendanceStatus } from '../attendance/attendance-session.ts';
import type { GradeStatus } from '../gradebook/grade.ts';
import type { AuditEvent } from '../security/audit-event.ts';
import type { AssignmentId, StudentId } from '../shared/ids.ts';
import { compareDates, type LocalDate } from '../shared/local-date.ts';
import { classSkills, type ClassSkillsInput } from '../standards/class-skills.ts';
import {
  evidenceAsOf,
  levelled,
  minStudentsShown,
  shownCounts,
} from '../standards/school-skills.ts';
import type { SupportOutcome } from '../standards/support-plan.ts';
import { timeSaved } from '../standards/time-saved.ts';
import {
  pilotGoalKinds,
  type PilotGoal,
  type PilotGoalKind,
  type PilotMeasure,
  type PilotPeriod,
} from './pilot.ts';

/** One class's recorded results, as the pilot reads them. */
export interface PilotClassData {
  /** Tested work, grades, submissions and practice: what skill levels come from. */
  readonly evidence: ClassSkillsInput;
  /** All the class's work with a due date, tested or not, and the teacher's grades on it. */
  readonly work: readonly { readonly id: AssignmentId; readonly dueDate: LocalDate | null }[];
  readonly grades: readonly {
    readonly assignmentId: AssignmentId;
    readonly studentId: StudentId;
    readonly status: GradeStatus;
  }[];
  readonly attendance: readonly AttendanceSession[];
}

export interface PilotData {
  readonly classes: readonly PilotClassData[];
  /** Support plans, by the day the teacher approved them and the outcome they recorded. */
  readonly plans: readonly {
    readonly approvedOn: LocalDate;
    readonly outcome: SupportOutcome | null;
  }[];
  /** Approved AI work, by the day it was approved. */
  readonly approvals: readonly (Pick<AuditEvent, 'action' | 'count'> & {
    readonly day: LocalDate;
  })[];
}

export type PilotValues = Readonly<Record<PilotGoalKind, number | null>>;

const within = (day: LocalDate | null, period: PilotPeriod): boolean =>
  day !== null && compareDates(day, period.from) >= 0 && compareDates(day, period.to) <= 0;

const percent = (part: number, whole: number): number => Math.round((part / whole) * 100);

/**
 * The share of students' standard results at "demonstrated", as the work due by the period's
 * last day stood, over the classes with enough students on a standard to show it.
 */
function mastery(data: PilotData, period: PilotPeriod): number | null {
  let results = 0;
  let demonstrated = 0;
  for (const cls of data.classes) {
    for (const skill of classSkills(evidenceAsOf(cls.evidence, period.to))) {
      const shown = shownCounts(skill.counts);
      if (shown === null) continue;
      results += levelled(shown);
      demonstrated += shown.demonstrated;
    }
  }
  return results === 0 ? null : percent(demonstrated, results);
}

const turnedIn: readonly GradeStatus[] = ['graded', 'late'];

/**
 * Of the work due in the period that the teacher marked turned in (graded or late) or missing,
 * the share turned in. Excused and not-yet-graded work is left out.
 */
function completion(data: PilotData, period: PilotPeriod): number | null {
  let done = 0;
  let counted = 0;
  const students = new Set<StudentId>();
  for (const cls of data.classes) {
    const due = new Set(cls.work.filter((w) => within(w.dueDate, period)).map((w) => w.id));
    for (const grade of cls.grades) {
      if (!due.has(grade.assignmentId)) continue;
      const isDone = turnedIn.includes(grade.status);
      if (!isDone && grade.status !== 'missing') continue;
      counted += 1;
      if (isDone) done += 1;
      students.add(grade.studentId);
    }
  }
  return students.size < minStudentsShown ? null : percent(done, counted);
}

/** Present and tardy days over every day recorded, on submitted registers in the period. */
function attendance(data: PilotData, period: PilotPeriod): number | null {
  const statuses: AttendanceStatus[] = [];
  const students = new Set<StudentId>();
  for (const cls of data.classes) {
    for (const session of cls.attendance) {
      if (session.status !== 'submitted' || !within(session.date, period)) continue;
      for (const record of session.records) {
        statuses.push(record.status);
        students.add(record.studentId);
      }
    }
  }
  const rate = attendanceRate(attendanceSummary(statuses));
  return students.size < minStudentsShown || rate === null ? null : Math.round(rate);
}

/** Support plans approved in the period that their teacher recorded as having worked. */
const support = (data: PilotData, period: PilotPeriod): number =>
  data.plans.filter((plan) => within(plan.approvedOn, period) && plan.outcome === 'worked').length;

/** Hours saved by AI work teachers approved in the period, to one decimal, by the stated method. */
function hoursSaved(data: PilotData, period: PilotPeriod): number {
  const { minutes } = timeSaved(data.approvals.filter((event) => within(event.day, period)));
  return Math.round(minutes / 6) / 10;
}

/** How each goal is measured over a period. */
export const pilotMeasurers: Readonly<
  Record<PilotGoalKind, (data: PilotData, period: PilotPeriod) => number | null>
> = {
  mastery,
  completion,
  attendance,
  support,
  time_saved: hoursSaved,
};

/** Every goal's value over one period. */
export const measurePeriod = (data: PilotData, period: PilotPeriod): PilotValues =>
  Object.fromEntries(
    pilotGoalKinds.map((kind) => [kind, pilotMeasurers[kind](data, period)]),
  ) as Record<PilotGoalKind, number | null>;

/** The chosen goals before and after, the change, and whether each target was reached. */
export function pilotMeasures(
  goals: readonly PilotGoal[],
  before: PilotValues,
  after: PilotValues,
): PilotMeasure[] {
  return goals.map(({ kind, target }) => {
    const was = before[kind];
    const is = after[kind];
    return {
      kind,
      target,
      before: was,
      after: is,
      change: was === null || is === null ? null : Math.round((is - was) * 10) / 10,
      met: target === null || is === null ? null : is >= target,
    };
  });
}
