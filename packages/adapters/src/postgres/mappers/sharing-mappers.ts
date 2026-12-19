import {
  allModes,
  assistantSubjects,
  contentKinds,
  defaultGameModes,
  gradeLevels,
  languages,
  planBodyFromJson,
  reportReasons,
  searchTextOf,
  shareAudiences,
  sharedKinds,
  sharedStatuses,
  type GameContent,
  type GameModeChoice,
  type ResourceReport,
  type ResourceReportId,
  type SchoolId,
  type SharedContent,
  type SharedResource,
  type SharedResourceId,
  type UserId,
} from '@thp/domain';
import type { SharedResourceReportsTable, SharedResourcesTable } from '../schema.ts';
import { oneOf, readJson, toJson, type TimedRowMapper } from './columns.ts';

const column = 'shared_resources.content';
const fail = (): Error => new Error(`Unexpected value in ${column}`);

const record = (value: unknown): Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw fail();
  return value as Record<string, unknown>;
};

const list = (value: unknown): unknown[] => {
  if (!Array.isArray(value)) throw fail();
  return value;
};

const text = (value: unknown): string => {
  if (typeof value !== 'string') throw fail();
  return value;
};

const textOrNull = (value: unknown): string | null => (value === null ? null : text(value));

const strings = (value: unknown, where = column): string[] => {
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) {
    throw new Error(`Unexpected value in ${where}`);
  }
  return value;
};

const criteria = (value: unknown) =>
  list(value).map((row) => {
    const criterion = record(row);
    return { name: text(criterion.name), descriptors: strings(criterion.descriptors) };
  });

const modeChoices: readonly GameModeChoice[] = [
  allModes,
  ...defaultGameModes.all().map((mode) => mode.id),
];

function gameContent(value: unknown): GameContent {
  const content = record(value);
  oneOf(contentKinds, content.kind, column);
  list(content.items);
  return content as unknown as GameContent;
}

/** Each kind's shape, checked so a changed database fails loudly. */
const readers: Readonly<
  Record<SharedContent['kind'], (c: Record<string, unknown>) => SharedContent>
> = {
  plan: (c) => ({ kind: 'plan', title: textOrNull(c.title), body: planBodyFromJson(c.body) }),
  game: (c) => ({
    kind: 'game',
    mode: oneOf(modeChoices, c.mode, column),
    content: gameContent(c.content),
  }),
  rubric: (c) => ({
    kind: 'rubric',
    levels: list(c.levels).map((row) => {
      const level = record(row);
      if (typeof level.points !== 'number') throw fail();
      return { label: text(level.label), points: level.points };
    }),
    criteria: criteria(c.criteria),
  }),
  project: (c) => {
    const content = record(c.content);
    return {
      kind: 'project',
      content: {
        title: text(content.title),
        scenario: text(content.scenario),
        days: list(content.days).map((day) => strings(day)),
        materials: strings(content.materials),
        deliverables: strings(content.deliverables),
        criteria: criteria(content.criteria),
      },
      standards: strings(c.standards),
      angle: textOrNull(c.angle),
    };
  },
};

function sharedContent(value: unknown): SharedContent {
  const content = record(readJson(value));
  return readers[oneOf(sharedKinds, content.kind, column)](content);
}

export const sharedResourceMapper: TimedRowMapper<SharedResource, SharedResourcesTable> = {
  toRow: (resource) => ({
    id: resource.id,
    school_id: resource.schoolId,
    teacher_id: resource.teacherId,
    author_name: resource.authorName,
    source_id: resource.sourceId,
    kind: resource.content.kind,
    title: resource.title,
    summary: resource.summary,
    search_text: searchTextOf(resource),
    subject: resource.subject,
    grade: resource.grade,
    language: resource.language,
    standards: toJson(resource.standards),
    audience: resource.audience,
    status: resource.status,
    review_note: resource.reviewNote,
    content: toJson(resource.content),
    copies: resource.copies,
    created_at: resource.createdAt,
    updated_at: resource.updatedAt,
    reviewed_at: resource.reviewedAt,
  }),
  fromRow: (row) => ({
    id: row.id as SharedResourceId,
    schoolId: row.school_id as SchoolId,
    teacherId: row.teacher_id as UserId,
    authorName: row.author_name,
    sourceId: row.source_id,
    title: row.title,
    summary: row.summary,
    subject:
      row.subject === null
        ? null
        : oneOf(assistantSubjects, row.subject, 'shared_resources.subject'),
    grade: row.grade === null ? null : oneOf(gradeLevels, row.grade, 'shared_resources.grade'),
    language: oneOf(languages, row.language, 'shared_resources.language'),
    standards: strings(readJson(row.standards), 'shared_resources.standards'),
    audience: oneOf(shareAudiences, row.audience, 'shared_resources.audience'),
    status: oneOf(sharedStatuses, row.status, 'shared_resources.status'),
    reviewNote: row.review_note,
    content: sharedContent(row.content),
    copies: row.copies,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    reviewedAt: row.reviewed_at,
  }),
};

export const resourceReportMapper: TimedRowMapper<ResourceReport, SharedResourceReportsTable> = {
  toRow: (report) => ({
    id: report.id,
    resource_id: report.resourceId,
    school_id: report.schoolId,
    reporter_id: report.reporterId,
    reason: report.reason,
    note: report.note,
    created_at: report.createdAt,
  }),
  fromRow: (row) => ({
    id: row.id as ResourceReportId,
    resourceId: row.resource_id as SharedResourceId,
    schoolId: row.school_id as SchoolId,
    reporterId: row.reporter_id as UserId,
    reason: oneOf(reportReasons, row.reason, 'shared_resource_reports.reason'),
    note: row.note,
    createdAt: row.created_at,
  }),
};
