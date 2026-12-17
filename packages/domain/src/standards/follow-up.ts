import type { AssignmentId, StudentId } from '../shared/ids.ts';
import { compareDates, type LocalDate } from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, optionalText, type ValidationError } from '../shared/validation.ts';
import {
  levelForPercent,
  percentOnStandard,
  skillLevels,
  type SkillAssignment,
  type SkillGrade,
  type SkillLevel,
  type SkillSubmission,
} from './student-skills.ts';
import { supportOutcomes, type SupportOutcome, type SupportPlan } from './support-plan.ts';

export const maxOutcomeNoteLength = 500;

type Leveled = Exclude<SkillLevel, 'not_enough'>;

/** One student of a plan: their score when it was approved and on its follow-up check. */
export interface FollowUpRow {
  readonly studentId: StudentId;
  readonly before: number | null;
  readonly after: number | null;
  /** After minus before, in percentage points; null unless both are known. */
  readonly change: number | null;
  readonly beforeLevel: Leveled | null;
  readonly afterLevel: Leveled | null;
}

export interface FollowUpResults {
  /** In the plan's order (lowest first when it was approved). */
  readonly rows: readonly FollowUpRow[];
  /** Students with a confirmed result on the check. */
  readonly withResult: number;
  /** Students whose level on the check is above their level when the plan was approved. */
  readonly movedUp: number;
  /** Whole points, over the students with both scores; null when there are none. */
  readonly averageChange: number | null;
}

/** reteach < practice < demonstrated. */
const rank = (level: Leveled): number => skillLevels.indexOf(level);

/**
 * A plan's before and after, from teacher-confirmed results only: each student's percent on the
 * standard when the plan was approved, beside their percent on the follow-up check, by the same
 * rules as their skill level. No AI; nothing is estimated.
 */
export function followUpResults(
  plan: SupportPlan,
  check: SkillAssignment,
  work: {
    readonly grades: readonly (SkillGrade & { readonly studentId: StudentId })[];
    readonly submissions: readonly (SkillSubmission & { readonly studentId: StudentId })[];
  },
): FollowUpResults {
  const rows = plan.students.map((studentId): FollowUpRow => {
    const before = plan.baseline?.[studentId] ?? null;
    const after = percentOnStandard(
      plan.standard,
      check,
      work.grades.find((g) => g.studentId === studentId && g.assignmentId === check.id),
      work.submissions.find((s) => s.studentId === studentId && s.assignmentId === check.id),
    );
    return {
      studentId,
      before,
      after,
      change: before === null || after === null ? null : after - before,
      beforeLevel: before === null ? null : levelForPercent(before),
      afterLevel: after === null ? null : levelForPercent(after),
    };
  });
  const changes = rows.flatMap((row) => (row.change === null ? [] : [row.change]));
  return {
    rows,
    withResult: rows.filter((row) => row.after !== null).length,
    movedUp: rows.filter(
      (row) =>
        row.beforeLevel !== null &&
        row.afterLevel !== null &&
        rank(row.afterLevel) > rank(row.beforeLevel),
    ).length,
    averageChange:
      changes.length === 0
        ? null
        : Math.round(changes.reduce((sum, change) => sum + change, 0) / changes.length),
  };
}

/** Links an assignment as the plan's follow-up check, or unlinks it with null. */
export const linkFollowUp = (
  plan: SupportPlan,
  assignmentId: AssignmentId | null,
): SupportPlan => ({
  ...plan,
  followUpAssignmentId: assignmentId,
});

const isOutcome = (value: string): value is SupportOutcome =>
  (supportOutcomes as readonly string[]).includes(value);

/** Records the teacher's verdict on the plan, with an optional note; a later one replaces it. */
export function recordOutcome(
  plan: SupportPlan,
  outcome: string,
  note: string,
  now: Date,
): Result<SupportPlan, ValidationError> {
  if (!isOutcome(outcome)) return invalid('outcome', 'required');
  const text = optionalText('outcomeNote', note, maxOutcomeNoteLength);
  if (!text.ok) return text;
  return ok({ ...plan, outcome, outcomeNote: text.value, outcomeAt: now });
}

/** From its review date until the teacher records an outcome. */
export const isReviewDue = (plan: SupportPlan, today: LocalDate): boolean =>
  plan.outcome === null && compareDates(today, plan.reviewDate) >= 0;
