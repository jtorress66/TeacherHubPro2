import { describe, expect, it } from 'vitest';
import {
  recordViewDay,
  type ClassId,
  type RecordView,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type { RecordViewLog } from '@thp/ports';

const school = 'school-a' as SchoolId;

/** A view of student-1 in class-1 by teacher-1; Postgres tests seed them. */
export function aRecordView(overrides: Partial<RecordView> & { readonly at?: Date } = {}): RecordView {
  const at = overrides.at ?? new Date('2026-12-18T10:00:00Z');
  return {
    schoolId: school,
    viewerId: 'teacher-1' as UserId,
    studentId: 'student-1' as StudentId,
    classId: 'class-1' as ClassId,
    kind: 'student_record',
    day: recordViewDay(at),
    ...overrides,
    at,
  };
}

/** Shared suite for the access log. Uses teacher-1, teacher-2, class-1 and its students. */
export function recordViewLogContract(name: string, make: () => RecordViewLog): void {
  describe(`${name} (RecordViewLog contract)`, () => {
    it('keeps one entry per person, student and day', async () => {
      const log = make();
      await log.record(aRecordView());
      await log.record(aRecordView({ kind: 'report_card', at: new Date('2026-12-18T15:00:00Z') }));
      await log.record(aRecordView({ at: new Date('2026-12-19T09:00:00Z') }));

      const views = await log.listForSchool(school, 10);
      expect(views.map((v) => [v.day, v.kind])).toEqual([
        ['2026-12-19', 'student_record'],
        ['2026-12-18', 'student_record'],
      ]);
    });

    it('keeps each person and each student apart, newest first', async () => {
      const log = make();
      await log.record(aRecordView());
      await log.record(
        aRecordView({ viewerId: 'teacher-2' as UserId, at: new Date('2026-12-18T11:00:00Z') }),
      );
      await log.record(
        aRecordView({
          studentId: 'student-one' as StudentId,
          kind: 'support_plans',
          at: new Date('2026-12-18T12:00:00Z'),
        }),
      );

      const views = await log.listForSchool(school, 10);
      expect(views).toEqual([
        aRecordView({
          studentId: 'student-one' as StudentId,
          kind: 'support_plans',
          at: new Date('2026-12-18T12:00:00Z'),
        }),
        aRecordView({ viewerId: 'teacher-2' as UserId, at: new Date('2026-12-18T11:00:00Z') }),
        aRecordView(),
      ]);
      expect(await log.listForSchool(school, 2)).toHaveLength(2);
    });

    it("never lists another school's entries", async () => {
      const log = make();
      await log.record(aRecordView());

      expect(await log.listForSchool('school-b' as SchoolId, 10)).toEqual([]);
    });
  });
}
