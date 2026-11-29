import type { SampleSchool, SchoolId } from '@thp/domain';

/** Whether a school is a visitor's sample school, for the use cases that refuse there. */
export interface SampleSchoolReader {
  /** Null for every real school. */
  find(schoolId: SchoolId): Promise<SampleSchool | null>;
}

export interface SampleSchoolRepository extends SampleSchoolReader {
  save(sample: SampleSchool): Promise<void>;
  /**
   * Adds `count` AI tries in one step when the total stays within `limit`; false, and nothing
   * changes, otherwise. Two tries at once can never both take the last one.
   */
  useAiTries(schoolId: SchoolId, count: number, limit: number): Promise<boolean>;
  /** Unscoped on purpose: every sample school, oldest first, for the super admin. */
  list(): Promise<readonly SampleSchool[]>;
  /** Unscoped on purpose: the worker erases every sample school that has ended. */
  listOver(now: Date): Promise<readonly SchoolId[]>;
}

/** Deletes a sample school and everything in it. Unlike a real school, no proof is kept. */
export interface SampleSchoolEraser {
  eraseSample(schoolId: SchoolId): Promise<void>;
}
