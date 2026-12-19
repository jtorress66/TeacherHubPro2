import type { PilotClass, PilotMeasure, PilotPeriod } from '../pilots/pilot.ts';
import { daysCounted, type Pilot } from '../pilots/pilot.ts';
import { approvalActions, type ApprovalAction } from '../security/audit-event.ts';
import type { ClassId, ImpactReportId, SchoolId } from '../shared/ids.ts';
import { addDays, compareDates, parseLocalDate, type LocalDate } from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, optionalText, requiredText, type ValidationError } from '../shared/validation.ts';
import type { SupportImpact } from '../standards/school-skills.ts';
import type { TimeSaved } from '../standards/time-saved.ts';

/**
 * TeacherHubPro 2.0 verified impact report: a school's results over a period it chooses, beside
 * the same number of days just before it, frozen when published and sealed with a fingerprint so
 * anyone given the report can check it was not changed. Counts only, from recorded results; no AI.
 */
export const impactLimits = {
  title: 120,
  /** Four weeks, both ends counted. */
  minDays: 28,
  /** A year (a leap year included), both ends counted. */
  maxDays: 366,
  /** The period may start this many days ago at most. */
  startDaysBack: 730,
  summary: 2000,
  /** How long a share link works. */
  linkDays: 365,
} as const;

export interface ImpactInput {
  readonly title: string;
  readonly from: string;
  readonly to: string;
  /** Empty for every class. */
  readonly classIds: readonly string[];
}

export interface ImpactChoice {
  readonly title: string;
  readonly during: PilotPeriod;
  readonly classIds: readonly ClassId[];
}

/** A pilot that finished in the period, as its frozen report stood when the report was made. */
export interface ImpactPilot {
  readonly name: string;
  readonly startDate: LocalDate;
  readonly endDate: LocalDate;
  readonly measures: readonly PilotMeasure[];
  readonly lesson: string | null;
}

export interface ImpactApprovals {
  readonly action: ApprovalAction;
  /** Times teachers approved this kind of AI work in the period. */
  readonly approvals: number;
}

/** Everything the report shows; the part the fingerprint seals. */
export interface ImpactContent {
  readonly schoolName: string;
  readonly title: string;
  readonly before: PilotPeriod;
  readonly during: PilotPeriod;
  readonly everyClass: boolean;
  readonly classes: readonly PilotClass[];
  /** Every measure, before and during, without targets. */
  readonly measures: readonly PilotMeasure[];
  /** Support plans approved in the period, every outcome counted, the unsuccessful too. */
  readonly support: SupportImpact;
  readonly approvals: readonly ImpactApprovals[];
  readonly timeSaved: TimeSaved;
  readonly pilots: readonly ImpactPilot[];
}

export interface ImpactShare {
  /** Only the hash of the link's token is kept. */
  readonly tokenHash: string;
  readonly expiresAt: Date;
}

export interface ImpactReport {
  readonly id: ImpactReportId;
  readonly schoolId: SchoolId;
  readonly content: ImpactContent;
  readonly publishedAt: Date;
  /** SHA-256 of {@link impactFingerprintText}, in hex. */
  readonly fingerprint: string;
  /** The school's own words; not sealed, and labelled as theirs. */
  readonly summary: string | null;
  /** Whether TeacherHubPro may count it, without the school's name, in its overall totals. */
  readonly inTotals: boolean;
  readonly share: ImpactShare | null;
  readonly updatedAt: Date;
}

const dayInMs = 24 * 60 * 60 * 1000;

/** Checks the title, the period and the classes chosen for a report. */
export function checkImpactInput(
  input: ImpactInput,
  context: { readonly today: LocalDate; readonly schoolClasses: readonly ClassId[] },
): Result<ImpactChoice, ValidationError> {
  const title = requiredText('title', input.title, impactLimits.title);
  if (!title.ok) return title;
  const from = parseLocalDate('from', input.from.trim());
  if (!from.ok) return from;
  const to = parseLocalDate('to', input.to.trim());
  if (!to.ok) return to;
  if (compareDates(from.value, addDays(context.today, -impactLimits.startDaysBack)) < 0) {
    return invalid('from', 'not_allowed');
  }
  if (compareDates(to.value, context.today) > 0) return invalid('to', 'not_allowed');
  if (compareDates(to.value, from.value) <= 0) return invalid('to', 'invalid_order');
  const days = daysCounted(from.value, to.value);
  if (days < impactLimits.minDays) return invalid('to', 'too_short');
  if (days > impactLimits.maxDays) return invalid('to', 'too_long');
  const classIds = [...new Set(input.classIds)] as ClassId[];
  if (classIds.some((id) => !context.schoolClasses.includes(id))) {
    return invalid('classIds', 'not_allowed');
  }
  return ok({ title: title.value, during: { from: from.value, to: to.value }, classIds });
}

/** The same number of days just before the period. */
export function periodBefore(during: PilotPeriod): PilotPeriod {
  const days = daysCounted(during.from, during.to);
  return { from: addDays(during.from, -days), to: addDays(during.from, -1) };
}

const within = (day: LocalDate, period: PilotPeriod): boolean =>
  compareDates(day, period.from) >= 0 && compareDates(day, period.to) <= 0;

/** Approvals of AI work in the period, by kind, in the approvals log's order; kinds with none left out. */
export function approvalsByAction(
  events: readonly { readonly action: string; readonly day: LocalDate }[],
  period: PilotPeriod,
): ImpactApprovals[] {
  return approvalActions.flatMap((action) => {
    const approvals = events.filter((e) => e.action === action && within(e.day, period)).length;
    return approvals === 0 ? [] : [{ action, approvals }];
  });
}

/** Pilots whose measured time ended in the period, oldest first, as their reports were frozen. */
export function pilotsInPeriod(pilots: readonly Pilot[], period: PilotPeriod): ImpactPilot[] {
  return pilots
    .flatMap((pilot) =>
      pilot.report === null || !within(pilot.report.after.to, period)
        ? []
        : [
            {
              name: pilot.name,
              startDate: pilot.startDate,
              endDate: pilot.report.after.to,
              measures: pilot.report.measures,
              lesson: pilot.lesson,
            },
          ],
    )
    .sort((a, b) => compareDates(a.endDate, b.endDate) || a.name.localeCompare(b.name));
}

/** JSON with every object's keys in order, so the same report always gives the same text. */
export function canonicalJson(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (typeof value === 'object' && value !== null) {
    const entries = Object.entries(value as Record<string, unknown>)
      .filter(([, v]) => v !== undefined)
      .sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0));
    return `{${entries.map(([k, v]) => `${JSON.stringify(k)}:${canonicalJson(v)}`).join(',')}}`;
  }
  return JSON.stringify(value);
}

/** The text the fingerprint is made from: the report's id, when it was published, and its content. */
export const impactFingerprintText = (
  report: Pick<ImpactReport, 'id' | 'publishedAt' | 'content'>,
): string =>
  canonicalJson({
    id: report.id,
    publishedAt: report.publishedAt.toISOString(),
    content: report.content,
  });

/** The report code printed on it: the fingerprint's first 12 characters, in three groups. */
export function impactCode(fingerprint: string): string {
  const head = fingerprint.slice(0, 12).toUpperCase();
  return [head.slice(0, 4), head.slice(4, 8), head.slice(8, 12)].join('-');
}

/** A published report: frozen content and its fingerprint, no summary, not shared. */
export function publishImpactReport(
  facts: Pick<ImpactReport, 'id' | 'schoolId'>,
  content: ImpactContent,
  fingerprint: string,
  now: Date,
): ImpactReport {
  return {
    ...facts,
    content,
    publishedAt: now,
    fingerprint,
    summary: null,
    inTotals: false,
    share: null,
    updatedAt: now,
  };
}

/** The school's own summary; blank clears it. */
export function setImpactSummary(
  report: ImpactReport,
  summary: string,
  now: Date,
): Result<ImpactReport, ValidationError> {
  const text = optionalText('summary', summary, impactLimits.summary);
  if (!text.ok) return text;
  return ok({ ...report, summary: text.value, updatedAt: now });
}

export const setImpactInTotals = (
  report: ImpactReport,
  inTotals: boolean,
  now: Date,
): ImpactReport => ({ ...report, inTotals, updatedAt: now });

/** A new share link, replacing any earlier one; it works for a year. */
export const shareImpactReport = (
  report: ImpactReport,
  tokenHash: string,
  now: Date,
): ImpactReport => ({
  ...report,
  share: { tokenHash, expiresAt: new Date(now.getTime() + impactLimits.linkDays * dayInMs) },
  updatedAt: now,
});

export const stopSharingImpact = (report: ImpactReport, now: Date): ImpactReport => ({
  ...report,
  share: null,
  updatedAt: now,
});

/** Whether the share link still opens the report. */
export const isImpactShareOpen = (report: ImpactReport, now: Date): boolean =>
  report.share !== null && report.share.expiresAt.getTime() > now.getTime();

/** Newest first. */
export const byImpactOrder = (a: ImpactReport, b: ImpactReport): number =>
  b.publishedAt.getTime() - a.publishedAt.getTime() || a.id.localeCompare(b.id);
