import type { LetterGrade } from '../gradebook/letter-grade.ts';
import { maxSignedNameLength } from '../consents/consent.ts';
import type { ClassId, Id, SchoolId, StudentId, UserId } from '../shared/ids.ts';
import { err, ok, type Result } from '../shared/result.ts';
import { requiredText, type ValidationError } from '../shared/validation.ts';

export type ProgressReportId = Id<'ProgressReport'>;
/** One sending: the reports a teacher sent a class's families together. */
export type ProgressBatchId = Id<'ProgressBatch'>;

export const maxProgressTitleLength = 150;

/**
 * A copy of a student's report card as it was when sent: the teacher-confirmed grades by
 * category, the overall grade, attendance and the teacher's comment. Later changes never alter it,
 * so a signature is always for exactly what the family read.
 */
export interface ProgressSnapshot {
  readonly className: string;
  readonly categories: readonly {
    readonly name: string;
    readonly weightPercent: number;
    readonly percentage: number;
  }[];
  readonly overall: number | null;
  readonly letter: LetterGrade | null;
  readonly attendance: {
    readonly present: number;
    readonly absent: number;
    readonly tardy: number;
    readonly excused: number;
    readonly rate: number | null;
    readonly days: number;
  };
  readonly comment: string | null;
}

/** A progress report sent to one student's family, which they sign to say they have read it. */
export interface ProgressReport {
  readonly id: ProgressReportId;
  readonly batchId: ProgressBatchId;
  readonly schoolId: SchoolId;
  readonly classId: ClassId;
  readonly studentId: StudentId;
  readonly authorId: UserId;
  readonly title: string;
  readonly snapshot: ProgressSnapshot;
  readonly sentAt: Date;
  /** The name the family typed as their signature; null until they sign. */
  readonly signedName: string | null;
  readonly signedAt: Date | null;
}

export function createProgressReport(input: {
  readonly id: ProgressReportId;
  readonly batchId: ProgressBatchId;
  readonly schoolId: SchoolId;
  readonly classId: ClassId;
  readonly studentId: StudentId;
  readonly authorId: UserId;
  readonly title: string;
  readonly snapshot: ProgressSnapshot;
  readonly sentAt: Date;
}): Result<ProgressReport, ValidationError> {
  const title = requiredText('title', input.title, maxProgressTitleLength);
  if (!title.ok) return title;
  return ok({ ...input, title: title.value, signedName: null, signedAt: null });
}

export type ProgressSignError = ValidationError | { readonly code: 'already_signed' };

/** The family signs once, typing their name, to say they have read the report. */
export function signProgressReport(
  report: ProgressReport,
  signedName: string,
  at: Date,
): Result<ProgressReport, ProgressSignError> {
  if (report.signedAt !== null) return err({ code: 'already_signed' });
  const name = requiredText('signedName', signedName, maxSignedNameLength);
  if (!name.ok) return name;
  return ok({ ...report, signedName: name.value, signedAt: at });
}

export const progressCounts = (
  reports: readonly ProgressReport[],
): { readonly signed: number; readonly waiting: number } => {
  const signed = reports.filter((r) => r.signedAt !== null).length;
  return { signed, waiting: reports.length - signed };
};
