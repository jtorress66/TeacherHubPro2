import type { Kysely } from 'kysely';
import type {
  ClassId,
  ProgressBatchId,
  ProgressReport,
  ProgressReportId,
  ProgressSnapshot,
  SchoolId,
  StudentId,
  UserId,
} from '@thp/domain';
import type { ProgressReportRepository } from '@thp/ports';
import { readJson, toJson } from '../mappers/columns.ts';
import type { Database, ProgressReportsTable } from '../schema.ts';
import { upsert } from '../upsert.ts';

type StoredRow = Omit<ProgressReportsTable, 'snapshot'> & { readonly snapshot: unknown };

const toReport = (row: StoredRow): ProgressReport => ({
  id: row.id as ProgressReportId,
  batchId: row.batch_id as ProgressBatchId,
  schoolId: row.school_id as SchoolId,
  classId: row.class_id as ClassId,
  studentId: row.student_id as StudentId,
  authorId: row.author_id as UserId,
  title: row.title,
  snapshot: readJson(row.snapshot) as ProgressSnapshot,
  sentAt: row.sent_at,
  signedName: row.signed_name,
  signedAt: row.signed_at,
});

export class PostgresProgressReportRepository implements ProgressReportRepository {
  constructor(private readonly db: Kysely<Database>) {}

  save(report: ProgressReport): Promise<void> {
    return upsert(this.db, 'progress_reports', {
      id: report.id,
      batch_id: report.batchId,
      school_id: report.schoolId,
      class_id: report.classId,
      student_id: report.studentId,
      author_id: report.authorId,
      title: report.title,
      snapshot: toJson(report.snapshot),
      sent_at: report.sentAt,
      signed_name: report.signedName,
      signed_at: report.signedAt,
    });
  }

  async find(schoolId: SchoolId, id: ProgressReportId): Promise<ProgressReport | null> {
    const row = await this.inSchool(schoolId).where('id', '=', id).executeTakeFirst();
    return row === undefined ? null : toReport(row);
  }

  async listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly ProgressReport[]> {
    const rows = await this.inSchool(schoolId)
      .where('class_id', '=', classId)
      .orderBy('sent_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(toReport);
  }

  async listByBatch(
    schoolId: SchoolId,
    batchId: ProgressBatchId,
  ): Promise<readonly ProgressReport[]> {
    const rows = await this.inSchool(schoolId)
      .where('batch_id', '=', batchId)
      .orderBy('sent_at')
      .orderBy('id')
      .execute();
    return rows.map(toReport);
  }

  async listByStudent(
    schoolId: SchoolId,
    studentId: StudentId,
  ): Promise<readonly ProgressReport[]> {
    const rows = await this.inSchool(schoolId)
      .where('student_id', '=', studentId)
      .orderBy('sent_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(toReport);
  }

  async listBySchool(schoolId: SchoolId): Promise<readonly ProgressReport[]> {
    const rows = await this.inSchool(schoolId).orderBy('sent_at').orderBy('id').execute();
    return rows.map(toReport);
  }

  async removeByStudent(schoolId: SchoolId, studentId: StudentId): Promise<void> {
    await this.db
      .deleteFrom('progress_reports')
      .where('school_id', '=', schoolId)
      .where('student_id', '=', studentId)
      .execute();
  }

  private inSchool(schoolId: SchoolId) {
    return this.db.selectFrom('progress_reports').selectAll().where('school_id', '=', schoolId);
  }
}
