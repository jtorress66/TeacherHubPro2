import type { GrowthGoalId, SchoolId, UserId } from '../shared/ids.ts';
import { parseLocalDate, type LocalDate } from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, requiredText, type ValidationError } from '../shared/validation.ts';

/**
 * TeacherHubPro 2.0 growth coach: what a teacher can choose to work on. Private to the teacher:
 * no colleague, school admin or super admin ever reads a goal's words.
 */
export const growthFoci = [
  'questioning',
  'feedback',
  'differentiation',
  'engagement',
  'routines',
  'assessment',
  'data_use',
] as const;
export type GrowthFocus = (typeof growthFoci)[number];

export const isGrowthFocus = (value: unknown): value is GrowthFocus =>
  typeof value === 'string' && (growthFoci as readonly string[]).includes(value);

export const goalStatuses = ['active', 'achieved', 'set_aside'] as const;
export type GoalStatus = (typeof goalStatuses)[number];

export const isGoalStatus = (value: unknown): value is GoalStatus =>
  typeof value === 'string' && (goalStatuses as readonly string[]).includes(value);

export const goalLimits = { title: 120, active: 3 } as const;

export interface GrowthGoal {
  readonly id: GrowthGoalId;
  readonly schoolId: SchoolId;
  readonly ownerId: UserId;
  readonly title: string;
  readonly focus: GrowthFocus;
  readonly targetDate: LocalDate | null;
  readonly status: GoalStatus;
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

export interface GoalInput {
  readonly title: string;
  readonly focus: string;
  /** A day (YYYY-MM-DD), or blank for none. */
  readonly targetDate: string;
}

function checkGoal(
  input: GoalInput,
): Result<Pick<GrowthGoal, 'title' | 'focus' | 'targetDate'>, ValidationError> {
  const title = requiredText('title', input.title, goalLimits.title);
  if (!title.ok) return title;
  if (!isGrowthFocus(input.focus)) return invalid('focus', 'required');
  const day = input.targetDate.trim();
  if (day === '') return ok({ title: title.value, focus: input.focus, targetDate: null });
  const targetDate = parseLocalDate('targetDate', day);
  if (!targetDate.ok) return targetDate;
  return ok({ title: title.value, focus: input.focus, targetDate: targetDate.value });
}

/** A new active goal; a teacher works on at most {@link goalLimits.active} at a time. */
export function newGoal(
  facts: Pick<GrowthGoal, 'id' | 'schoolId' | 'ownerId'>,
  input: GoalInput,
  activeGoals: number,
  now: Date,
): Result<GrowthGoal, ValidationError> {
  if (activeGoals >= goalLimits.active) return invalid('goals', 'too_large');
  const checked = checkGoal(input);
  if (!checked.ok) return checked;
  return ok({ ...facts, ...checked.value, status: 'active', createdAt: now, updatedAt: now });
}

/** Marks a goal achieved, set aside or active again (within the limit of active goals). */
export function setGoalStatus(
  goal: GrowthGoal,
  status: GoalStatus,
  activeGoals: number,
  now: Date,
): Result<GrowthGoal, ValidationError> {
  if (status === 'active' && goal.status !== 'active' && activeGoals >= goalLimits.active) {
    return invalid('goals', 'too_large');
  }
  return ok({ ...goal, status, updatedAt: now });
}

/** Newest first: active goals, then achieved, then set aside. */
export const byGoalOrder = (a: GrowthGoal, b: GrowthGoal): number =>
  goalStatuses.indexOf(a.status) - goalStatuses.indexOf(b.status) ||
  b.createdAt.getTime() - a.createdAt.getTime();
