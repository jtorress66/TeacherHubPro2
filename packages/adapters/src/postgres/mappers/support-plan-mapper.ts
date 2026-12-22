import {
  activityMinutesRange,
  suggestableSupports,
  supportLevels,
  supportMaterials,
  supportOutcomes,
  type AssignmentId,
  type ClassId,
  type PlanSupport,
  type SchoolId,
  type StudentId,
  type SupportActivity,
  type SupportPlan,
  type SupportPlanId,
  type UserId,
} from '@thp/domain';
import type { SupportPlansTable } from '../schema.ts';
import { localDate, oneOf, readJson, toJson, type RowMapper } from './columns.ts';

const list = (value: unknown, column: string): unknown[] => {
  const parsed = readJson(value);
  if (!Array.isArray(parsed)) throw new Error(`Unexpected value in ${column}`);
  return parsed;
};

const activity = (value: unknown): SupportActivity => {
  const row = value as Partial<SupportActivity> | null;
  const text = row?.text;
  const minutes = row?.minutes;
  if (
    typeof text !== 'string' ||
    typeof minutes !== 'number' ||
    minutes < activityMinutesRange.min ||
    minutes > activityMinutesRange.max
  ) {
    throw new Error('Unexpected value in support_plans.activities');
  }
  return { text, minutes };
};

const planSupport = (value: unknown): PlanSupport => {
  const row = (value ?? {}) as Record<string, unknown>;
  return {
    support: oneOf(suggestableSupports, row.support, 'support_plans.supports'),
    students: list(row.students, 'support_plans.supports').map((id) => String(id) as StudentId),
  };
};

/** Each student's percent when the plan was approved: a whole number or null. */
function baselineOf(value: unknown): Record<string, number | null> {
  const parsed = readJson(value);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Unexpected value in support_plans.baseline');
  }
  return Object.fromEntries(
    Object.entries(parsed).map(([id, percent]) => {
      if (percent !== null && typeof percent !== 'number') {
        throw new Error('Unexpected value in support_plans.baseline');
      }
      return [id, percent];
    }),
  );
}

export const supportPlanMapper: RowMapper<SupportPlan, SupportPlansTable> = {
  toRow: (plan) => ({
    id: plan.id,
    school_id: plan.schoolId,
    class_id: plan.classId,
    teacher_id: plan.teacherId,
    standard: plan.standard,
    level: plan.level,
    students: toJson(plan.students),
    goal: plan.goal,
    strategy: plan.strategy,
    activities: toJson(plan.activities),
    materials: toJson(plan.materials),
    follow_up_check: plan.check,
    review_date: plan.reviewDate,
    approved_at: plan.approvedAt,
    baseline: plan.baseline === null ? null : toJson(plan.baseline),
    follow_up_assignment_id: plan.followUpAssignmentId,
    outcome: plan.outcome,
    outcome_note: plan.outcomeNote,
    outcome_at: plan.outcomeAt,
    supports: toJson(plan.supports),
  }),
  fromRow: (row) => ({
    id: row.id as SupportPlanId,
    schoolId: row.school_id as SchoolId,
    classId: row.class_id as ClassId,
    teacherId: row.teacher_id as UserId,
    standard: row.standard,
    level: oneOf(supportLevels, row.level, 'support_plans.level'),
    students: list(row.students, 'support_plans.students').map((id) => String(id) as StudentId),
    goal: row.goal,
    strategy: row.strategy,
    activities: list(row.activities, 'support_plans.activities').map(activity),
    materials: list(row.materials, 'support_plans.materials').map((m) =>
      oneOf(supportMaterials, m, 'support_plans.materials'),
    ),
    check: row.follow_up_check,
    reviewDate: localDate(row.review_date, 'support_plans.review_date'),
    approvedAt: row.approved_at,
    baseline: row.baseline === null ? null : baselineOf(row.baseline),
    followUpAssignmentId: row.follow_up_assignment_id as AssignmentId | null,
    outcome:
      row.outcome === null ? null : oneOf(supportOutcomes, row.outcome, 'support_plans.outcome'),
    outcomeNote: row.outcome_note,
    outcomeAt: row.outcome_at,
    supports: list(row.supports, 'support_plans.supports').map(planSupport),
  }),
};
