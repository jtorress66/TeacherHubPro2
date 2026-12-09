import { describe, expect, it } from 'vitest';
import type { ClassId, SchoolId, StudentId, UserId } from '../shared/ids.ts';
import { errorOf, valueOf } from '../test-support.ts';
import {
  createProgressReport,
  maxProgressTitleLength,
  progressCounts,
  signProgressReport,
  type ProgressBatchId,
  type ProgressReport,
  type ProgressReportId,
  type ProgressSnapshot,
} from './progress-report.ts';

const sentAt = new Date('2026-12-10T15:00:00Z');
const snapshot: ProgressSnapshot = {
  className: 'Math 3',
  categories: [{ name: 'Tests', weightPercent: 60, percentage: 88 }],
  overall: 88,
  letter: 'B',
  attendance: { present: 40, absent: 2, tardy: 1, excused: 1, rate: 95.5, days: 44 },
  comment: 'Works hard.',
};
const input = {
  id: 'pr-1' as ProgressReportId,
  batchId: 'batch-1' as ProgressBatchId,
  schoolId: 'school-1' as SchoolId,
  classId: 'class-1' as ClassId,
  studentId: 'student-1' as StudentId,
  authorId: 'teacher-1' as UserId,
  title: '  First quarter progress ',
  snapshot,
  sentAt,
};
const report = (): ProgressReport => valueOf(createProgressReport(input));

describe('progress reports', () => {
  it('keeps a copy of the report card as it was when sent, waiting for a signature', () => {
    expect(report()).toEqual({
      ...input,
      title: 'First quarter progress',
      signedName: null,
      signedAt: null,
    });
  });

  it('needs a title of reasonable length', () => {
    expect(errorOf(createProgressReport({ ...input, title: ' ' }))).toEqual({
      field: 'title',
      code: 'required',
    });
    expect(
      errorOf(createProgressReport({ ...input, title: 'x'.repeat(maxProgressTitleLength + 1) })),
    ).toMatchObject({ field: 'title', code: 'too_long' });
  });

  it('is signed once, with the name the family types and the time', () => {
    const at = new Date('2026-12-11T01:00:00Z');
    const signed = valueOf(signProgressReport(report(), '  Ana Rivera ', at));

    expect(signed).toMatchObject({ signedName: 'Ana Rivera', signedAt: at });
    expect(errorOf(signProgressReport(signed, 'Someone else', at))).toEqual({
      code: 'already_signed',
    });
    expect(errorOf(signProgressReport(report(), '', at))).toEqual({
      field: 'signedName',
      code: 'required',
    });
  });

  it('counts the families who have signed and those still waiting', () => {
    const signed = valueOf(signProgressReport(report(), 'Ana', sentAt));
    expect(progressCounts([signed, report(), report()])).toEqual({ signed: 1, waiting: 2 });
  });
});
