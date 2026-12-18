import type { RecordView, SchoolId } from '@thp/domain';

/** Who opened which student's record: the privacy center's access log. */
export interface RecordViewLog {
  /** Keeps the view unless the same person already opened the same student's record that day. */
  record(view: RecordView): Promise<void>;
  /** The school's views, newest first. */
  listForSchool(schoolId: SchoolId, limit: number): Promise<readonly RecordView[]>;
}
