import {
  pilotGoalKinds,
  type ClassId,
  type Pilot,
  type PilotClass,
  type PilotGoal,
  type PilotId,
  type PilotMeasure,
  type PilotPeriod,
  type PilotReport,
  type SchoolId,
} from '@thp/domain';
import type { PilotsTable } from '../schema.ts';
import { localDate, oneOf, readJson, toJson, type TimedRowMapper } from './columns.ts';

export const fail = (column: string): Error => new Error(`Unexpected value in ${column}`);

export const record = (value: unknown, column: string): Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw fail(column);
  return value as Record<string, unknown>;
};

export const list = (value: unknown, column: string): unknown[] => {
  if (!Array.isArray(value)) throw fail(column);
  return value;
};

export const text = (value: unknown, column: string): string => {
  if (typeof value !== 'string') throw fail(column);
  return value;
};

export const numberOrNull = (value: unknown, column: string): number | null => {
  if (value === null) return null;
  if (typeof value !== 'number') throw fail(column);
  return value;
};

const booleanOrNull = (value: unknown, column: string): boolean | null => {
  if (value === null || typeof value === 'boolean') return value;
  throw fail(column);
};

function goalOf(value: unknown): PilotGoal {
  const column = 'pilots.goals';
  const goal = record(value, column);
  return {
    kind: oneOf(pilotGoalKinds, goal.kind, column),
    target: numberOrNull(goal.target, column),
  };
}

export function periodOf(value: unknown, column: string): PilotPeriod {
  const period = record(value, column);
  return {
    from: localDate(text(period.from, column), column),
    to: localDate(text(period.to, column), column),
  };
}

export function classOf(value: unknown, column: string): PilotClass {
  const cls = record(value, column);
  return {
    id: text(cls.id, column) as ClassId,
    name: text(cls.name, column),
    teacher: text(cls.teacher, column),
  };
}

export function measureOf(value: unknown, column: string): PilotMeasure {
  const m = record(value, column);
  return {
    kind: oneOf(pilotGoalKinds, m.kind, column),
    target: numberOrNull(m.target, column),
    before: numberOrNull(m.before, column),
    after: numberOrNull(m.after, column),
    change: numberOrNull(m.change, column),
    met: booleanOrNull(m.met, column),
  };
}

function reportOf(value: unknown): PilotReport {
  const column = 'pilots.report';
  const report = record(value, column);
  return {
    before: periodOf(report.before, column),
    after: periodOf(report.after, column),
    classes: list(report.classes, column).map((c) => classOf(c, column)),
    measures: list(report.measures, column).map((m) => measureOf(m, column)),
  };
}

export const pilotMapper: TimedRowMapper<Pilot, PilotsTable> = {
  toRow: (pilot) => ({
    id: pilot.id,
    school_id: pilot.schoolId,
    name: pilot.name,
    start_date: pilot.startDate,
    end_date: pilot.endDate,
    class_ids: toJson(pilot.classIds),
    goals: toJson(pilot.goals),
    lesson: pilot.lesson,
    report: pilot.report === null ? null : toJson(pilot.report),
    finished_at: pilot.finishedAt,
    created_at: pilot.createdAt,
    updated_at: pilot.updatedAt,
  }),
  fromRow: (row) => ({
    id: row.id as PilotId,
    schoolId: row.school_id as SchoolId,
    name: row.name,
    startDate: localDate(row.start_date, 'pilots.start_date'),
    endDate: localDate(row.end_date, 'pilots.end_date'),
    classIds: list(readJson(row.class_ids), 'pilots.class_ids').map(
      (id) => text(id, 'pilots.class_ids') as ClassId,
    ),
    goals: list(readJson(row.goals), 'pilots.goals').map(goalOf),
    lesson: row.lesson,
    report: row.report === null ? null : reportOf(readJson(row.report)),
    finishedAt: row.finished_at,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }),
};
