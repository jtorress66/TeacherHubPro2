import type { SchoolId } from '../shared/ids.ts';
import { compareDates, type LocalDate } from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, type ValidationError } from '../shared/validation.ts';
import type { MapBasis } from './curriculum-map.ts';

/** When the school plans to teach each standard: a month, 1 to 12, by code. */
export interface ScheduleMonths {
  /** The month the school year starts in. */
  readonly firstMonth: number;
  /** Only the standards with a month. */
  readonly months: Readonly<Record<string, number>>;
}

/** The school's schedule for one list, subject, grade and course. */
export interface StandardsSchedule extends ScheduleMonths {
  readonly schoolId: SchoolId;
  readonly basis: MapBasis;
}

/** The year's months in the school's order. */
export const schoolYearMonths = (firstMonth: number): readonly number[] =>
  Array.from({ length: 12 }, (_, i) => ((firstMonth - 1 + i) % 12) + 1);

const monthOf = (text: string): number | null => {
  const month = Number(text);
  return /^\d{1,2}$/u.test(text) && month >= 1 && month <= 12 ? month : null;
};

/** Checks the months a school chose. When the school year starts is asked, never guessed. */
export function createScheduleMonths(
  input: { readonly firstMonth: string; readonly months: Readonly<Record<string, string>> },
  codes: readonly string[],
): Result<ScheduleMonths, ValidationError> {
  if (input.firstMonth === '') return invalid('firstMonth', 'required');
  const firstMonth = monthOf(input.firstMonth);
  if (firstMonth === null) return invalid('firstMonth', 'not_allowed');
  const months: Record<string, number> = {};
  for (const code of codes) {
    const text = input.months[code] ?? '';
    if (text === '') continue;
    const month = monthOf(text);
    if (month === null) return invalid('months', 'not_allowed');
    months[code] = month;
  }
  return ok({ firstMonth, months });
}

/**
 * `on_time`: taught by the end of its month, or its month is not over yet. `behind`: its month is
 * over and it is not taught. `caught_up`: taught after its month.
 */
export type ScheduleStatus = 'on_time' | 'behind' | 'caught_up' | 'not_scheduled';

/** The first day after a month of the school year that `today` is in. */
function dayAfter(month: number, firstMonth: number, today: LocalDate): LocalDate {
  const [year, now] = today.split('-').map(Number) as [number, number];
  const startYear = now >= firstMonth ? year : year - 1;
  const monthYear = month >= firstMonth ? startYear : startYear + 1;
  return new Date(Date.UTC(monthYear, month, 1)).toISOString().slice(0, 10) as LocalDate;
}

/** Where one standard is in the school's schedule on a day. */
export function scheduleStatus(input: {
  readonly month: number | null;
  readonly firstMonth: number;
  readonly today: LocalDate;
  readonly taughtOn: LocalDate | null;
}): ScheduleStatus {
  const { month, taughtOn, today } = input;
  if (month === null) return 'not_scheduled';
  const over = dayAfter(month, input.firstMonth, today);
  if (compareDates(taughtOn ?? today, over) < 0) return 'on_time';
  return taughtOn === null ? 'behind' : 'caught_up';
}
