import type { SchoolId, StudentId } from '@thp/domain';
import type { StudentProfileRepository } from '@thp/ports';
import { aStudentProfile } from '../fixtures.ts';
import { batchFindableContract, scopedRepositoryContract } from './scoped-repository.contract.ts';

/** Shared suite for students' supports and interests. Ids are `student-<id>`, so Postgres seeds them. */
export function studentProfileRepositoryContract(
  name: string,
  make: () => StudentProfileRepository,
): void {
  const profiles = {
    make,
    sample: (schoolId: SchoolId, id: string) =>
      aStudentProfile({ schoolId, id: `student-${id}` as StudentId }),
  };
  scopedRepositoryContract(`${name} student profiles`, {
    ...profiles,
    change: (profile) => ({
      ...profile,
      supports: ['read_aloud' as const],
      interests: [],
      shared: [],
      updatedAt: new Date('2026-12-18T15:00:00Z'),
    }),
  });
  batchFindableContract(`${name} student profiles`, profiles);
}
