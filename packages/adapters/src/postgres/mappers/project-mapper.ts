import {
  languages,
  type AssignmentId,
  type ClassId,
  type Project,
  type ProjectCriterion,
  type ProjectId,
  type SchoolId,
  type UserId,
} from '@thp/domain';
import type { ProjectsTable } from '../schema.ts';
import { oneOf, readJson, toJson, type TimedRowMapper } from './columns.ts';

const fail = (column: string): Error => new Error(`Unexpected value in ${column}`);

const strings = (value: unknown, column: string): string[] => {
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) throw fail(column);
  return value;
};

const list = (value: unknown, column: string): unknown[] => {
  if (!Array.isArray(value)) throw fail(column);
  return value;
};

function criterion(value: unknown): ProjectCriterion {
  const column = 'projects.criteria';
  if (typeof value !== 'object' || value === null) throw fail(column);
  const row = value as Record<string, unknown>;
  if (typeof row.name !== 'string') throw fail(column);
  return { name: row.name, descriptors: strings(row.descriptors, column) };
}

export const projectMapper: TimedRowMapper<Project, ProjectsTable> = {
  toRow: (project) => ({
    id: project.id,
    school_id: project.schoolId,
    class_id: project.classId,
    owner_id: project.ownerId,
    standards: toJson(project.standards),
    angle: project.angle,
    language: project.language,
    title: project.title,
    scenario: project.scenario,
    days: toJson(project.days),
    materials: toJson(project.materials),
    deliverables: toJson(project.deliverables),
    criteria: toJson(project.criteria),
    status: project.status,
    assignment_id: project.assignmentId,
    created_at: project.createdAt,
    updated_at: project.updatedAt,
  }),
  fromRow: (row) => ({
    id: row.id as ProjectId,
    schoolId: row.school_id as SchoolId,
    classId: row.class_id as ClassId,
    ownerId: row.owner_id as UserId,
    standards: strings(readJson(row.standards), 'projects.standards'),
    angle: row.angle,
    language: oneOf(languages, row.language, 'projects.language'),
    title: row.title,
    scenario: row.scenario,
    days: list(readJson(row.days), 'projects.days').map((day) => strings(day, 'projects.days')),
    materials: strings(readJson(row.materials), 'projects.materials'),
    deliverables: strings(readJson(row.deliverables), 'projects.deliverables'),
    criteria: list(readJson(row.criteria), 'projects.criteria').map(criterion),
    status: oneOf(['draft', 'assigned'] as const, row.status, 'projects.status'),
    assignmentId: row.assignment_id as AssignmentId | null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }),
};
