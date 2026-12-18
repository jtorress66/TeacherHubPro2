import type { Kysely } from 'kysely';
import {
  recordViewKinds,
  type ClassId,
  type RecordView,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type { RecordViewLog } from '@thp/ports';
import { localDate, oneOf } from '../mappers/columns.ts';
import type { Database } from '../schema.ts';

export class PostgresRecordViewLog implements RecordViewLog {
  constructor(private readonly db: Kysely<Database>) {}

  async record(view: RecordView): Promise<void> {
    await this.db
      .insertInto('record_views')
      .values({
        school_id: view.schoolId,
        viewer_id: view.viewerId,
        student_id: view.studentId,
        class_id: view.classId,
        kind: view.kind,
        day: view.day,
        opened_at: view.at,
      })
      .onConflict((conflict) =>
        conflict.columns(['school_id', 'viewer_id', 'student_id', 'day']).doNothing(),
      )
      .execute();
  }

  async listForSchool(schoolId: SchoolId, limit: number): Promise<readonly RecordView[]> {
    const rows = await this.db
      .selectFrom('record_views')
      .selectAll()
      .where('school_id', '=', schoolId)
      .orderBy('opened_at', 'desc')
      .limit(limit)
      .execute();
    return rows.map((row) => ({
      schoolId: row.school_id as SchoolId,
      viewerId: row.viewer_id as UserId,
      studentId: row.student_id as StudentId,
      classId: row.class_id as ClassId,
      kind: oneOf(recordViewKinds, row.kind, 'record_views.kind'),
      day: localDate(row.day, 'record_views.day'),
      at: row.opened_at,
    }));
  }
}
