import {
  materialSupportAreas,
  type AdaptedQuestion,
  type AdaptedText,
  type AssignmentId,
  type AssignmentVersion,
  type AssignmentVersionId,
  type QuestionId,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type { AssignmentVersionsTable } from '../schema.ts';
import { oneOf, readJson, toJson, type RowMapper } from './columns.ts';

const list = (value: unknown, column: string): unknown[] => {
  const parsed = readJson(value);
  if (!Array.isArray(parsed)) throw new Error(`Unexpected value in ${column}`);
  return parsed;
};

const text = (value: unknown): string => {
  if (typeof value !== 'string') throw new Error('Unexpected value in assignment_versions.content');
  return value;
};

const textOrNull = (value: unknown): string | null => (value === null ? null : text(value));

const question = (value: unknown): AdaptedQuestion => {
  const row = (value ?? {}) as Record<string, unknown>;
  return {
    id: text(row.id) as QuestionId,
    prompt: text(row.prompt),
    instructions: textOrNull(row.instructions ?? null),
    options: list(row.options, 'assignment_versions.content').map(text),
  };
};

function contentOf(value: unknown): AdaptedText {
  const parsed = readJson(value);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error('Unexpected value in assignment_versions.content');
  }
  const row = parsed as Record<string, unknown>;
  return {
    instructions: textOrNull(row.instructions ?? null),
    questions: list(row.questions, 'assignment_versions.content').map(question),
  };
}

export const assignmentVersionMapper: RowMapper<AssignmentVersion, AssignmentVersionsTable> = {
  toRow: (version) => ({
    id: version.id,
    school_id: version.schoolId,
    assignment_id: version.assignmentId,
    areas: toJson(version.areas),
    content: toJson(version.text),
    student_ids: toJson(version.studentIds),
    source_key: version.sourceKey,
    approved_by: version.approvedBy,
    approved_at: version.approvedAt,
  }),
  fromRow: (row) => ({
    id: row.id as AssignmentVersionId,
    schoolId: row.school_id as SchoolId,
    assignmentId: row.assignment_id as AssignmentId,
    areas: list(row.areas, 'assignment_versions.areas').map((area) =>
      oneOf(materialSupportAreas, area, 'assignment_versions.areas'),
    ),
    text: contentOf(row.content),
    studentIds: list(row.student_ids, 'assignment_versions.student_ids').map(
      (id) => String(id) as StudentId,
    ),
    sourceKey: row.source_key,
    approvedBy: row.approved_by as UserId,
    approvedAt: row.approved_at,
  }),
};
