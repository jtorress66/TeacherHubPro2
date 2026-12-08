import { planCatalog, type PlanId } from '../billing/plan-catalog.ts';
import {
  addDays,
  compareDates,
  instantIn,
  localDateIn,
  type LocalDate,
} from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, requiredText, type ValidationError } from '../shared/validation.ts';
import { businessTimeZone } from './business.ts';

// Business health: what customers paid, what running TeacherHubPro cost, and what was left, week
// by week. Each number comes from its source (Stripe, Anthropic, Bunny) or from the founder's own
// list of fixed monthly costs; a source that is not connected is shown as such, never guessed.

/** What customers paid in a period, from Stripe, in cents. */
export interface Income {
  readonly grossCents: number;
  readonly feeCents: number;
  readonly refundCents: number;
}

export const netIncomeCents = (income: Income): number =>
  income.grossCents - income.feeCents - income.refundCents;

/**
 * Where a number came from: the real account, a made-up sample (development), no key yet, the
 * service did not answer, or (for a month-to-date bill) the first reading, with nothing to compare.
 */
export const healthSourceStatuses = [
  'live',
  'sample',
  'not_connected',
  'unavailable',
  'starting',
] as const;
export type HealthSourceStatus = (typeof healthSourceStatuses)[number];

export interface HealthSources {
  readonly income: HealthSourceStatus;
  readonly claude: HealthSourceStatus;
  readonly bunny: HealthSourceStatus;
}

/** One week's numbers, Monday to Sunday (Puerto Rico time); null when its source gave none. */
export interface HealthWeek {
  readonly week: LocalDate;
  readonly income: Income | null;
  readonly claudeCents: number | null;
  readonly bunnyCents: number | null;
  readonly sources: HealthSources;
  readonly updatedAt: Date;
}

/** A cost the founder types in, such as Render or Hostinger, paid every month. */
export interface FixedCost {
  readonly id: string;
  readonly name: string;
  readonly monthlyCents: number;
  readonly createdAt: Date;
}

const maxFixedCostDollars = 100_000;
const dollarsPattern = /^\$?\s*(\d{1,6})(?:\.(\d{1,2}))?$/u;

/** A fixed cost's name and monthly amount, from the form ("25", "$3.99"). */
export function checkFixedCost(input: {
  readonly name: string;
  readonly dollars: string;
}): Result<{ readonly name: string; readonly monthlyCents: number }, ValidationError> {
  const name = requiredText('name', input.name, 60);
  if (!name.ok) return name;
  const match = dollarsPattern.exec(input.dollars.trim());
  if (match === null) return invalid('dollars', 'invalid_format');
  const cents = Number(match[1]) * 100 + Number((match[2] ?? '0').padEnd(2, '0'));
  if (cents > maxFixedCostDollars * 100) return invalid('dollars', 'too_large');
  return ok({ name: name.value, monthlyCents: cents });
}

/** A monthly cost's share of one week: 12 months spread over 52 weeks. */
export const weeklyShareCents = (monthlyCents: number): number =>
  Math.round((monthlyCents * 12) / 52);

const monthsPer = { month: 1, year: 12 } as const;

/** What a subscription brings in each month, in cents (a yearly price divided by 12). */
export function monthlyValueCents(planId: PlanId, quantity: number): number {
  const plan = planCatalog[planId];
  return Math.round((plan.priceCents * quantity) / monthsPer[plan.pricePer]);
}

/** The Monday of the week an instant falls in, Puerto Rico time. */
export function healthWeekOf(now: Date, timeZone: string = businessTimeZone): LocalDate {
  const today = localDateIn(now, timeZone);
  const weekday = new Date(`${today}T00:00:00Z`).getUTCDay(); // 0 = Sunday
  return addDays(today, -((weekday + 6) % 7));
}

/** The hour (Puerto Rico time) the numbers are read each day. */
export const healthRefreshHour = 6;

/** True from `healthRefreshHour` until today's numbers have been read. */
export function healthRefreshIsDue(
  now: Date,
  lastRefreshedAt: Date | null,
  timeZone: string = businessTimeZone,
): boolean {
  const today = localDateIn(now, timeZone);
  if (lastRefreshedAt !== null && localDateIn(lastRefreshedAt, timeZone) === today) return false;
  return now.getTime() >= instantIn(today, healthRefreshHour, 0, timeZone).getTime();
}

/** A month-to-date bill as read on one day (Bunny gives only "this month so far"). */
export interface BillReading {
  readonly day: LocalDate;
  readonly monthCents: number;
}

/**
 * What a month-to-date bill grew by from `from` to `to` (both included), from daily readings; a
 * reading lower than the one before means a new month began. Null without a reading from before
 * `from` to start from.
 */
export function billCentsBetween(
  readings: readonly BillReading[],
  from: LocalDate,
  to: LocalDate,
): number | null {
  const sorted = [...readings].sort((a, b) => compareDates(a.day, b.day));
  const before = sorted.filter((r) => compareDates(r.day, from) < 0).at(-1);
  if (before === undefined) return null;
  let previous = before.monthCents;
  let total = 0;
  for (const reading of sorted) {
    if (compareDates(reading.day, from) < 0 || compareDates(reading.day, to) > 0) continue;
    total += reading.monthCents >= previous ? reading.monthCents - previous : reading.monthCents;
    previous = reading.monthCents;
  }
  return total;
}

/** What was left after every known cost; `complete` is false when a source is not connected. */
export function weekProfit(
  week: HealthWeek,
  fixedCents: number,
): { readonly cents: number; readonly complete: boolean } {
  const income = week.income === null ? 0 : netIncomeCents(week.income);
  const cents = income - (week.claudeCents ?? 0) - (week.bunnyCents ?? 0) - fixedCents;
  const complete = week.income !== null && week.claudeCents !== null && week.bunnyCents !== null;
  return { cents, complete };
}

export const healthJobKind = 'business.health';

/** The hour on Monday (Puerto Rico time) last week's numbers are emailed, after the 6:00 read. */
export const weeklyReportHour = 7;

/**
 * The week whose numbers are due by email: last week, from Monday at `weeklyReportHour` until
 * it has been sent (a missed Monday sends later in the week); null when nothing is due.
 */
export function weeklyReportDue(
  now: Date,
  lastSentWeek: LocalDate | null,
  timeZone: string = businessTimeZone,
): LocalDate | null {
  const thisWeek = healthWeekOf(now, timeZone);
  const week = addDays(thisWeek, -7);
  if (lastSentWeek !== null && compareDates(lastSentWeek, week) >= 0) return null;
  const sendFrom = instantIn(thisWeek, weeklyReportHour, 0, timeZone);
  return now.getTime() >= sendFrom.getTime() ? week : null;
}

/** The AI's notes on a week's numbers: at most this many, each this long at most. */
export const maxHealthNotes = 3;
export const maxHealthNoteLength = 280;
