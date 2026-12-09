import { describe, expect, it } from 'vitest';
import type { ProgressBatchDetail } from '@thp/application';
import { createProgressReport, signProgressReport } from '@thp/domain';
import type { ClassId, ProgressBatchId, ProgressReportId, SchoolId, UserId } from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { aStudent } from '@thp/testing';
import { progressCsv } from './progress-view.ts';

const sentAt = new Date('2026-12-10T15:00:00Z');
const reportFor = (id: string, studentId: string) => {
  const made = createProgressReport({
    id: id as ProgressReportId,
    batchId: 'b-1' as ProgressBatchId,
    schoolId: 'school-1' as SchoolId,
    classId: 'class-1' as ClassId,
    studentId: studentId as never,
    authorId: 'teacher-1' as UserId,
    title: 'First quarter',
    snapshot: {
      className: 'Math 3',
      categories: [],
      overall: null,
      letter: null,
      attendance: { present: 0, absent: 0, tardy: 0, excused: 0, rate: null, days: 0 },
      comment: null,
    },
    sentAt,
  });
  if (!made.ok) throw new Error('bad fixture');
  return made.value;
};

describe('progressCsv', () => {
  it('lists each student, signed with the name and time, or waiting', () => {
    const ana = aStudent({ id: 's-1' as never, firstName: 'Ana', lastName: 'Zayas' });
    const ben = aStudent({ id: 's-2' as never, firstName: 'Ben', lastName: 'Acosta' });
    const signed = signProgressReport(reportFor('r-1', 's-1'), 'Laura Zayas', sentAt);
    if (!signed.ok) throw new Error('could not sign');
    const found: ProgressBatchDetail = {
      title: 'First quarter',
      sentAt,
      rows: [
        { student: ben, report: reportFor('r-2', 's-2') },
        { student: ana, report: signed.value },
      ],
    };
    const when = new Intl.DateTimeFormat('en', {
      dateStyle: 'medium',
      timeStyle: 'short',
      timeZone: 'UTC',
    });

    expect(progressCsv(found, createTranslator('en'), when).split('\r\n')).toEqual([
      expect.stringContaining('Report,Student,Sent,Answer,Signed by,Signed'),
      'First quarter,Ben Acosta,"Dec 10, 2026, 3:00 PM",Waiting,,',
      'First quarter,Ana Zayas,"Dec 10, 2026, 3:00 PM",Signed,Laura Zayas,"Dec 10, 2026, 3:00 PM"',
      '',
    ]);
  });
});
