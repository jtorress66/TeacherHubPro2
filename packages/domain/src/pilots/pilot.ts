import type { ClassId, PilotId, SchoolId } from '../shared/ids.ts';
import { addDays, compareDates, parseLocalDate, type LocalDate } from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import {
  invalid,
  isWholeNumberIn,
  optionalText,
  outOfRange,
  requiredText,
  type NumberRange,
  type ValidationError,
} from '../shared/validation.ts';

/**
 * TeacherHubPro 2.0 structured pilot: a school tries the app for a set time, with goals measured
 * before and after from its own recorded results. Never estimated, never written by AI.
 */
export const pilotGoalKinds = [
  'mastery',
  'completion',
  'attendance',
  'support',
  'time_saved',
] as const;
export type PilotGoalKind = (typeof pilotGoalKinds)[number];

export const isPilotGoalKind = (value: unknown): value is PilotGoalKind =>
  typeof value === 'string' && (pilotGoalKinds as readonly string[]).includes(value);

/** What each goal is counted in: a share of students' results, support plans, or hours. */
export const pilotGoalUnits = {
  mastery: 'percent',
  completion: 'percent',
  attendance: 'percent',
  support: 'plans',
  time_saved: 'hours',
} as const satisfies Record<PilotGoalKind, string>;
export type PilotGoalUnit = (typeof pilotGoalUnits)[PilotGoalKind];

const targetRanges: Readonly<Record<PilotGoalUnit, NumberRange>> = {
  percent: { min: 1, max: 100 },
  plans: { min: 1, max: 1000 },
  hours: { min: 1, max: 10_000 },
};

export const pilotLimits = {
  name: 120,
  goals: 3,
  /** Four weeks, both ends counted. */
  minDays: 28,
  /** Twenty-six weeks, both ends counted. */
  maxDays: 182,
  /** A pilot may start this many days ago at most, for a school that has already begun. */
  startDaysBack: 90,
  /** And this many days ahead at most. */
  startDaysAhead: 180,
  lesson: 2000,
} as const;

export interface PilotGoal {
  readonly kind: PilotGoalKind;
  /** The value the school hopes to reach by the end, in the goal's unit; null for none. */
  readonly target: number | null;
}

/** Both ends included. */
export interface PilotPeriod {
  readonly from: LocalDate;
  readonly to: LocalDate;
}

/** One goal before and after; null where the recorded results are too few to say. */
export interface PilotMeasure {
  readonly kind: PilotGoalKind;
  readonly target: number | null;
  readonly before: number | null;
  readonly after: number | null;
  /** After minus before; null unless both are known. */
  readonly change: number | null;
  /** Whether "after" reached the target; null without a target or an "after". */
  readonly met: boolean | null;
}

/** A class taking part, as it was named when the report was made. */
export interface PilotClass {
  readonly id: ClassId;
  readonly name: string;
  readonly teacher: string;
}

/** The end-of-pilot report, frozen when the pilot finished so later edits never change it. */
export interface PilotReport {
  readonly before: PilotPeriod;
  readonly after: PilotPeriod;
  readonly classes: readonly PilotClass[];
  readonly measures: readonly PilotMeasure[];
}

export interface Pilot {
  readonly id: PilotId;
  readonly schoolId: SchoolId;
  readonly name: string;
  readonly startDate: LocalDate;
  readonly endDate: LocalDate;
  /** The classes taking part; empty means every class in the school. */
  readonly classIds: readonly ClassId[];
  readonly goals: readonly PilotGoal[];
  /** "What we learned": the school's own words, added once the pilot has finished. */
  readonly lesson: string | null;
  readonly createdAt: Date;
  readonly updatedAt: Date;
  readonly finishedAt: Date | null;
  readonly report: PilotReport | null;
}

export interface PilotInput {
  readonly name: string;
  readonly startDate: string;
  readonly endDate: string;
  /** Empty for every class. */
  readonly classIds: readonly string[];
  /** The goals chosen, each with its target as typed (blank for none). */
  readonly goals: readonly { readonly kind: string; readonly target: string }[];
}

const dayInMs = 24 * 60 * 60 * 1000;

/** Days from the first date to the second, both counted. */
export const daysCounted = (from: LocalDate, to: LocalDate): number =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / dayInMs) + 1;

/** The field a goal's target is typed in. */
export const targetField = (kind: PilotGoalKind): string => `target_${kind}`;

function checkGoals(goals: PilotInput['goals']): Result<readonly PilotGoal[], ValidationError> {
  if (goals.length === 0) return invalid('goals', 'required');
  if (goals.length > pilotLimits.goals) return invalid('goals', 'too_large');
  const checked: PilotGoal[] = [];
  for (const goal of goals) {
    const { kind } = goal;
    if (!isPilotGoalKind(kind)) return invalid('goals', 'required');
    if (checked.some((g) => g.kind === kind)) return invalid('goals', 'duplicate');
    const typed = goal.target.trim();
    const range = targetRanges[pilotGoalUnits[kind]];
    const target = typed === '' ? null : Number(typed);
    if (target !== null && !isWholeNumberIn(target, range)) {
      return outOfRange(targetField(kind), range);
    }
    checked.push({ kind, target });
  }
  return ok(checked);
}

function checkDates(
  input: PilotInput,
  today: LocalDate,
): Result<{ readonly startDate: LocalDate; readonly endDate: LocalDate }, ValidationError> {
  const start = parseLocalDate('startDate', input.startDate.trim());
  if (!start.ok) return start;
  const end = parseLocalDate('endDate', input.endDate.trim());
  if (!end.ok) return end;
  const startDate = start.value;
  const endDate = end.value;
  if (
    compareDates(startDate, addDays(today, -pilotLimits.startDaysBack)) < 0 ||
    compareDates(startDate, addDays(today, pilotLimits.startDaysAhead)) > 0
  ) {
    return invalid('startDate', 'not_allowed');
  }
  if (compareDates(endDate, startDate) <= 0) return invalid('endDate', 'invalid_order');
  const days = daysCounted(startDate, endDate);
  if (days < pilotLimits.minDays) return invalid('endDate', 'too_short');
  if (days > pilotLimits.maxDays) return invalid('endDate', 'too_long');
  return ok({ startDate, endDate });
}

/**
 * A new pilot. A school runs one at a time, so it can't start another until the last has
 * finished; its classes must be the school's own.
 */
export function newPilot(
  facts: Pick<Pilot, 'id' | 'schoolId'>,
  input: PilotInput,
  context: {
    readonly today: LocalDate;
    /** Whether the school has a pilot that hasn't finished. */
    readonly running: boolean;
    readonly schoolClasses: readonly ClassId[];
  },
  now: Date,
): Result<Pilot, ValidationError> {
  if (context.running) return invalid('pilot', 'not_allowed');
  const name = requiredText('name', input.name, pilotLimits.name);
  if (!name.ok) return name;
  const dates = checkDates(input, context.today);
  if (!dates.ok) return dates;
  const classIds = [...new Set(input.classIds)] as ClassId[];
  if (classIds.some((id) => !context.schoolClasses.includes(id))) {
    return invalid('classIds', 'not_allowed');
  }
  const goals = checkGoals(input.goals);
  if (!goals.ok) return goals;
  return ok({
    ...facts,
    name: name.value,
    ...dates.value,
    classIds,
    goals: goals.value,
    lesson: null,
    createdAt: now,
    updatedAt: now,
    finishedAt: null,
    report: null,
  });
}

export type PilotStatus = 'upcoming' | 'running' | 'finished';

export function pilotStatus(pilot: Pilot, today: LocalDate): PilotStatus {
  if (pilot.finishedAt !== null) return 'finished';
  return compareDates(today, pilot.startDate) < 0 ? 'upcoming' : 'running';
}

/** A running pilot whose end date has passed: it finishes the next time it is looked at. */
export const isPilotOver = (pilot: Pilot, today: LocalDate): boolean =>
  pilot.finishedAt === null && compareDates(today, pilot.endDate) > 0;

/**
 * The days measured: "after" from the start to today (or the end date, if sooner), and "before"
 * the same number of days just before the start. Null before the pilot has begun.
 */
export function pilotPeriods(
  pilot: Pick<Pilot, 'startDate' | 'endDate'>,
  today: LocalDate,
): { readonly before: PilotPeriod; readonly after: PilotPeriod } | null {
  if (compareDates(today, pilot.startDate) < 0) return null;
  const to = compareDates(today, pilot.endDate) > 0 ? pilot.endDate : today;
  const days = daysCounted(pilot.startDate, to);
  return {
    before: { from: addDays(pilot.startDate, -days), to: addDays(pilot.startDate, -1) },
    after: { from: pilot.startDate, to },
  };
}

/** Freezes the report. A pilot finishes once, and only after it has begun. */
export function finishPilot(
  pilot: Pilot,
  report: PilotReport,
  now: Date,
): Result<Pilot, ValidationError> {
  if (pilot.finishedAt !== null) return invalid('pilot', 'not_allowed');
  return ok({ ...pilot, report, finishedAt: now, updatedAt: now });
}

/** "What we learned", once the pilot has finished; blank clears it. */
export function setPilotLesson(
  pilot: Pilot,
  lesson: string,
  now: Date,
): Result<Pilot, ValidationError> {
  if (pilot.finishedAt === null) return invalid('lesson', 'not_allowed');
  const text = optionalText('lesson', lesson, pilotLimits.lesson);
  if (!text.ok) return text;
  return ok({ ...pilot, lesson: text.value, updatedAt: now });
}

/** Newest first. */
export const byPilotOrder = (a: Pilot, b: Pilot): number =>
  b.createdAt.getTime() - a.createdAt.getTime() || a.id.localeCompare(b.id);
