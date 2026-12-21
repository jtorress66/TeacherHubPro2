import { describe, expect, it } from 'vitest';
import type { AssignmentId, AssignmentVersionId, SchoolId, StudentId } from '@thp/domain';
import type { AssignmentVersionRepository } from '@thp/ports';
import { anAssignmentVersion } from '../fixtures.ts';
import { deletableContract, scopedRepositoryContract } from './scoped-repository.contract.ts';

/**
 * Shared suite for approved assignment versions. Fixtures use assignment-1 and teacher-1, so
 * Postgres tests seed those parents.
 */
export function assignmentVersionRepositoryContract(
  name: string,
  make: () => AssignmentVersionRepository,
): void {
  const versions = {
    make,
    sample: (schoolId: SchoolId, id: string) =>
      anAssignmentVersion({ schoolId, id: id as AssignmentVersionId }),
  };
  scopedRepositoryContract(`${name} assignment versions`, {
    ...versions,
    change: (version) => ({
      ...version,
      areas: ['math'] as const,
      studentIds: ['student-2' as StudentId],
      text: { instructions: null, questions: [] },
      sourceKey: 'def456',
    }),
    lists: [
      {
        name: 'listByAssignment',
        call: (repo, schoolId, version) => repo.listByAssignment(schoolId, version.assignmentId),
      },
    ],
  });
  deletableContract(`${name} assignment versions`, versions);

  describe(`${name} (AssignmentVersionRepository)`, () => {
    it('lists an assignment’s versions oldest first, with every part kept', async () => {
      const repo = make();
      const school = 'school-a' as SchoolId;
      const newer = anAssignmentVersion({
        schoolId: school,
        id: 'version-newer' as AssignmentVersionId,
        approvedAt: new Date('2026-12-22T10:00:00Z'),
        studentIds: [],
      });
      const older = anAssignmentVersion({
        schoolId: school,
        id: 'version-older' as AssignmentVersionId,
        approvedAt: new Date('2026-12-20T10:00:00Z'),
      });
      await repo.save(newer);
      await repo.save(older);

      expect(await repo.listByAssignment(school, older.assignmentId)).toEqual([older, newer]);
      expect(await repo.listByAssignment(school, 'assignment-9' as AssignmentId)).toEqual([]);
    });
  });
}
