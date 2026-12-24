import type { SchoolId, SchoolStandards } from '@thp/domain';

/** Each school's own list of standards, at most one per school. */
export interface SchoolStandardsRepository {
  /** Adds the school's list, or replaces the one it has. */
  save(list: SchoolStandards): Promise<void>;
  find(schoolId: SchoolId): Promise<SchoolStandards | null>;
  remove(schoolId: SchoolId): Promise<void>;
}
