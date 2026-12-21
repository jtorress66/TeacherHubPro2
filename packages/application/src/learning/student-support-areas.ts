import {
  materialAreasOf,
  type MaterialSupportArea,
  type SchoolId,
  type StudentId,
} from '@thp/domain';
import type { StudentProfileRepository } from '@thp/ports';

/**
 * Each student's learning-support areas, for AI work made for that student, when the teacher
 * keeps that on; otherwise nobody's. Only the areas ever reach the AI, never the supports.
 */
export async function supportAreasOf(
  deps: { readonly studentProfiles: StudentProfileRepository },
  schoolId: SchoolId,
  studentIds: readonly StudentId[],
  on: boolean,
): Promise<(studentId: StudentId) => readonly MaterialSupportArea[]> {
  const profiles = on ? await deps.studentProfiles.findByIds(schoolId, studentIds) : [];
  const areas = new Map(profiles.map((profile) => [profile.id, materialAreasOf(profile.supports)]));
  return (studentId) => areas.get(studentId) ?? [];
}
