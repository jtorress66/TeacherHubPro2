import type { RecordView, SchoolId } from '@thp/domain';
import type { RecordViewLog } from '@thp/ports';

/** The access log in memory: one entry per person, student and day. */
export class InMemoryRecordViewLog implements RecordViewLog {
  private readonly views: RecordView[] = [];

  record(view: RecordView): Promise<void> {
    const seen = this.views.some(
      (v) =>
        v.schoolId === view.schoolId &&
        v.viewerId === view.viewerId &&
        v.studentId === view.studentId &&
        v.day === view.day,
    );
    if (!seen) this.views.push(view);
    return Promise.resolve();
  }

  listForSchool(schoolId: SchoolId, limit: number): Promise<readonly RecordView[]> {
    return Promise.resolve(
      this.views
        .filter((v) => v.schoolId === schoolId)
        .sort((a, b) => b.at.getTime() - a.at.getTime())
        .slice(0, limit),
    );
  }

  /** Every entry, for tests. */
  all(): readonly RecordView[] {
    return this.views;
  }
}
