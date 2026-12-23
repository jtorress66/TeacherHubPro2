import { studentSupports, type SchoolId, type StudentId, type StudentProfile } from '@thp/domain';
import type { StudentProfilesTable } from '../schema.ts';
import { oneOf, readJson, toJson, type RowMapper } from './columns.ts';

const strings = (value: unknown, column: string): string[] => {
  const parsed = readJson(value);
  if (!Array.isArray(parsed) || !parsed.every((item) => typeof item === 'string')) {
    throw new Error(`Unexpected value in ${column}`);
  }
  return parsed;
};

const supportsOf = (value: unknown, column: string) =>
  strings(value, column).map((support) => oneOf(studentSupports, support, column));

export const studentProfileMapper: RowMapper<StudentProfile, StudentProfilesTable> = {
  toRow: (profile) => ({
    id: profile.id,
    school_id: profile.schoolId,
    supports: toJson(profile.supports),
    interests: toJson(profile.interests),
    shared_supports: toJson(profile.shared),
    updated_at: profile.updatedAt,
  }),
  fromRow: (row) => ({
    id: row.id as StudentId,
    schoolId: row.school_id as SchoolId,
    supports: supportsOf(row.supports, 'student_profiles.supports'),
    interests: strings(row.interests, 'student_profiles.interests'),
    shared: supportsOf(row.shared_supports, 'student_profiles.shared_supports'),
    updatedAt: row.updated_at,
  }),
};
