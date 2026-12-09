import type {
  ClassId,
  ProgressBatchId,
  ProgressReport,
  ProgressReportId,
  SchoolId,
  StudentId,
} from '@thp/domain';

/** Progress reports sent to families, each with its signature once the family signs. */
export interface ProgressReportRepository {
  /** Adds the report or replaces the one with the same ID (as when it is signed). */
  save(report: ProgressReport): Promise<void>;
  find(schoolId: SchoolId, id: ProgressReportId): Promise<ProgressReport | null>;
  /** A class's reports, newest sending first. */
  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly ProgressReport[]>;
  /** The reports of one sending. */
  listByBatch(schoolId: SchoolId, batchId: ProgressBatchId): Promise<readonly ProgressReport[]>;
  /** A student's reports, newest first. */
  listByStudent(schoolId: SchoolId, studentId: StudentId): Promise<readonly ProgressReport[]>;
  /** Every report in the school, oldest first. */
  listBySchool(schoolId: SchoolId): Promise<readonly ProgressReport[]>;
  /** Removes a student's reports (the student is being deleted). */
  removeByStudent(schoolId: SchoolId, studentId: StudentId): Promise<void>;
}
