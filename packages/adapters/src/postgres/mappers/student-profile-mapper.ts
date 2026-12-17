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

export const studentProfileMapper: RowMapper<StudentProfile, StudentProfilesTable> = {
  toRow: (profile) => ({
    id: profile.id,
    school_id: profile.schoolId,
    supports: toJson(profile.supports),
    interests: toJson(profile.interests),
    updated_at: profile.updatedAt,
  }),
  fromRow: (row) => ({
    id: row.id as StudentId,
    schoolId: row.school_id as SchoolId,
    supports: strings(row.supports, 'student_profiles.supports').map((support) =>
      oneOf(studentSupports, support, 'student_profiles.supports'),
    ),
    interests: strings(row.interests, 'student_profiles.interests'),
    updatedAt: row.updated_at,
  }),
};
