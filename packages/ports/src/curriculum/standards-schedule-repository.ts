import type { MapBasis, SchoolId, StandardsSchedule } from '@thp/domain';

/** When each school plans to teach its standards: one schedule for each list, subject and grade. */
export interface StandardsScheduleRepository {
  find(schoolId: SchoolId, basis: MapBasis): Promise<StandardsSchedule | null>;
  listBySchool(schoolId: SchoolId): Promise<readonly StandardsSchedule[]>;
  /** Saves the whole schedule in place of the one it had. */
  save(schedule: StandardsSchedule): Promise<void>;
  remove(schoolId: SchoolId, basis: MapBasis): Promise<void>;
}
