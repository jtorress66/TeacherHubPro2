import {
  approvalActions,
  savedMinutes,
  supportOutcomes,
  type ImpactContent,
  type ImpactPilot,
  type ImpactReport,
  type ImpactReportId,
  type SchoolId,
  type SupportImpact,
  type TimeSaved,
  type TimeSavingAction,
} from '@thp/domain';
import type { ImpactReportsTable } from '../schema.ts';
import { localDate, oneOf, readJson, toJson, type TimedRowMapper } from './columns.ts';
import {
  classOf,
  fail,
  list,
  measureOf,
  numberOrNull,
  periodOf,
  record,
  text,
} from './pilot-mappers.ts';

const column = 'impact_reports.content';

const number = (value: unknown): number => {
  if (typeof value !== 'number') throw fail(column);
  return value;
};

const textOrNull = (value: unknown): string | null => (value === null ? null : text(value, column));

function supportOf(value: unknown): SupportImpact {
  const support = record(value, column);
  const outcomes = record(support.outcomes, column);
  return {
    approved: number(support.approved),
    checked: number(support.checked),
    outcomes: Object.fromEntries(supportOutcomes.map((o) => [o, number(outcomes[o])])) as Record<
      (typeof supportOutcomes)[number],
      number
    >,
    compared: number(support.compared),
    movedUp: numberOrNull(support.movedUp, column),
    averageChange: numberOrNull(support.averageChange, column),
  };
}

const savingActions = Object.keys(savedMinutes) as TimeSavingAction[];

function timeSavedOf(value: unknown): TimeSaved {
  const saved = record(value, column);
  return {
    minutes: number(saved.minutes),
    items: list(saved.items, column).map((value) => {
      const item = record(value, column);
      return {
        action: oneOf(savingActions, item.action, column),
        units: number(item.units),
        minutesEach: number(item.minutesEach),
        minutes: number(item.minutes),
      };
    }),
  };
}

function pilotOf(value: unknown): ImpactPilot {
  const pilot = record(value, column);
  return {
    name: text(pilot.name, column),
    startDate: localDate(text(pilot.startDate, column), column),
    endDate: localDate(text(pilot.endDate, column), column),
    measures: list(pilot.measures, column).map((m) => measureOf(m, column)),
    lesson: textOrNull(pilot.lesson),
  };
}

function contentOf(value: unknown): ImpactContent {
  const content = record(value, column);
  if (typeof content.everyClass !== 'boolean') throw fail(column);
  return {
    schoolName: text(content.schoolName, column),
    title: text(content.title, column),
    before: periodOf(content.before, column),
    during: periodOf(content.during, column),
    everyClass: content.everyClass,
    classes: list(content.classes, column).map((c) => classOf(c, column)),
    measures: list(content.measures, column).map((m) => measureOf(m, column)),
    support: supportOf(content.support),
    approvals: list(content.approvals, column).map((value) => {
      const approval = record(value, column);
      return {
        action: oneOf(approvalActions, approval.action, column),
        approvals: number(approval.approvals),
      };
    }),
    timeSaved: timeSavedOf(content.timeSaved),
    pilots: list(content.pilots, column).map(pilotOf),
  };
}

export const impactReportMapper: TimedRowMapper<ImpactReport, ImpactReportsTable> = {
  toRow: (report) => ({
    id: report.id,
    school_id: report.schoolId,
    content: toJson(report.content),
    published_at: report.publishedAt,
    fingerprint: report.fingerprint,
    summary: report.summary,
    in_totals: report.inTotals,
    share_token_hash: report.share?.tokenHash ?? null,
    share_expires_at: report.share?.expiresAt ?? null,
    updated_at: report.updatedAt,
  }),
  fromRow: (row) => ({
    id: row.id as ImpactReportId,
    schoolId: row.school_id as SchoolId,
    content: contentOf(readJson(row.content)),
    publishedAt: row.published_at,
    fingerprint: row.fingerprint,
    summary: row.summary,
    inTotals: row.in_totals,
    share:
      row.share_token_hash === null || row.share_expires_at === null
        ? null
        : { tokenHash: row.share_token_hash, expiresAt: row.share_expires_at },
    updatedAt: row.updated_at,
  }),
};
