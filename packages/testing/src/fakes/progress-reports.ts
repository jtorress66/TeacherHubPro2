import type {
  ClassId,
  ProgressBatchId,
  ProgressReport,
  ProgressReportId,
  SchoolId,
  StudentId,
} from '@thp/domain';
import type { ProgressReportRepository } from '@thp/ports';

const newestFirst = (a: ProgressReport, b: ProgressReport) =>
  b.sentAt.getTime() - a.sentAt.getTime() || a.id.localeCompare(b.id);
const oldestFirst = (a: ProgressReport, b: ProgressReport) =>
  a.sentAt.getTime() - b.sentAt.getTime() || a.id.localeCompare(b.id);

export class InMemoryProgressReportRepository implements ProgressReportRepository {
  private reports: ProgressReport[] = [];

  save(report: ProgressReport): Promise<void> {
    this.reports = [...this.reports.filter((r) => r.id !== report.id), report];
    return Promise.resolve();
  }

  find(schoolId: SchoolId, id: ProgressReportId): Promise<ProgressReport | null> {
    return Promise.resolve(
      this.reports.find((r) => r.schoolId === schoolId && r.id === id) ?? null,
    );
  }

  listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly ProgressReport[]> {
    return this.list(schoolId, (r) => r.classId === classId, newestFirst);
  }

  listByBatch(schoolId: SchoolId, batchId: ProgressBatchId): Promise<readonly ProgressReport[]> {
    return this.list(schoolId, (r) => r.batchId === batchId, oldestFirst);
  }

  listByStudent(schoolId: SchoolId, studentId: StudentId): Promise<readonly ProgressReport[]> {
    return this.list(schoolId, (r) => r.studentId === studentId, newestFirst);
  }

  listBySchool(schoolId: SchoolId): Promise<readonly ProgressReport[]> {
    return this.list(schoolId, () => true, oldestFirst);
  }

  removeByStudent(schoolId: SchoolId, studentId: StudentId): Promise<void> {
    this.reports = this.reports.filter((r) => r.schoolId !== schoolId || r.studentId !== studentId);
    return Promise.resolve();
  }

  private list(
    schoolId: SchoolId,
    keep: (report: ProgressReport) => boolean,
    order: (a: ProgressReport, b: ProgressReport) => number,
  ): Promise<readonly ProgressReport[]> {
    return Promise.resolve(
      this.reports.filter((r) => r.schoolId === schoolId && keep(r)).sort(order),
    );
  }
}
