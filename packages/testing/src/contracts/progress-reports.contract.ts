import { describe, expect, it } from 'vitest';
import {
  createProgressReport,
  signProgressReport,
  type ClassId,
  type ProgressBatchId,
  type ProgressReport,
  type ProgressReportId,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type { ProgressReportRepository } from '@thp/ports';

/**
 * Uses the shared fixtures: teacher-1, class-1, and student-1 and student-one in school-a;
 * school-b is another school.
 */
const schoolA = 'school-a' as SchoolId;
const schoolB = 'school-b' as SchoolId;
const day = (n: number) => new Date(Date.UTC(2026, 11, n, 12));

function report(id: string, batch: string, studentId: string, n: number): ProgressReport {
  const made = createProgressReport({
    id: id as ProgressReportId,
    batchId: batch as ProgressBatchId,
    schoolId: schoolA,
    classId: 'class-1' as ClassId,
    studentId: studentId as StudentId,
    authorId: 'teacher-1' as UserId,
    title: `Progress ${batch}`,
    snapshot: {
      className: 'Math 3',
      categories: [{ name: 'Tests', weightPercent: 100, percentage: 91.5 }],
      overall: 91.5,
      letter: 'A',
      attendance: { present: 9, absent: 1, tardy: 0, excused: 0, rate: 90, days: 10 },
      comment: n % 2 === 0 ? null : 'Great term.',
    },
    sentAt: day(n),
  });
  if (!made.ok) throw new Error('bad fixture');
  return made.value;
}

export function progressReportRepositoryContract(
  name: string,
  make: () => Promise<ProgressReportRepository>,
): void {
  describe(`${name} (ProgressReportRepository contract)`, () => {
    it('keeps reports with their copy of the report card, in their own school only', async () => {
      const reports = await make();
      const first = report('pr-1', 'b-1', 'student-1', 1);
      await reports.save(first);

      expect(await reports.find(schoolA, first.id)).toEqual(first);
      expect(await reports.find(schoolB, first.id)).toBeNull();
      expect(await reports.listByClass(schoolB, 'class-1' as ClassId)).toEqual([]);
      expect(await reports.listBySchool(schoolB)).toEqual([]);
    });

    it('lists by class (newest sending first), by sending, by student and by school', async () => {
      const reports = await make();
      const old1 = report('pr-1', 'b-old', 'student-1', 1);
      const old2 = report('pr-2', 'b-old', 'student-one', 1);
      const new1 = report('pr-3', 'b-new', 'student-1', 5);
      for (const r of [old1, old2, new1]) await reports.save(r);

      expect((await reports.listByClass(schoolA, 'class-1' as ClassId)).map((r) => r.id)).toEqual([
        'pr-3',
        'pr-1',
        'pr-2',
      ]);
      expect(
        (await reports.listByBatch(schoolA, 'b-old' as ProgressBatchId)).map((r) => r.id).sort(),
      ).toEqual(['pr-1', 'pr-2']);
      expect(
        (await reports.listByStudent(schoolA, 'student-1' as StudentId)).map((r) => r.id),
      ).toEqual(['pr-3', 'pr-1']);
      expect((await reports.listBySchool(schoolA)).map((r) => r.id)).toEqual([
        'pr-1',
        'pr-2',
        'pr-3',
      ]);
    });

    it("keeps the family's signature, and removes a deleted student's reports", async () => {
      const reports = await make();
      const mine = report('pr-1', 'b-1', 'student-1', 1);
      const theirs = report('pr-2', 'b-1', 'student-one', 1);
      await reports.save(mine);
      await reports.save(theirs);
      const signed = signProgressReport(mine, 'Ana Rivera', day(2));
      if (!signed.ok) throw new Error('could not sign');
      await reports.save(signed.value);

      expect(await reports.find(schoolA, mine.id)).toEqual(signed.value);
      await reports.removeByStudent(schoolA, 'student-1' as StudentId);
      expect((await reports.listBySchool(schoolA)).map((r) => r.id)).toEqual(['pr-2']);
    });
  });
}
