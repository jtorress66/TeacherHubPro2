import type { ResourceReportId, SchoolId, SharedResourceId, UserId } from '../shared/ids.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, optionalText, type ValidationError } from '../shared/validation.ts';
import { sharingLimits, type SharedResource } from './shared-resource.ts';

/** Why a teacher reports a share to the owner. */
export const reportReasons = ['student_info', 'copied_work', 'wrong_content', 'other'] as const;
export type ReportReason = (typeof reportReasons)[number];

/** A teacher's report on a share; the owner hides the share or dismisses the report. */
export interface ResourceReport {
  readonly id: ResourceReportId;
  /** The reporting teacher's school. */
  readonly schoolId: SchoolId;
  readonly reporterId: UserId;
  readonly resourceId: SharedResourceId;
  readonly reason: ReportReason;
  readonly note: string | null;
  readonly createdAt: Date;
}

export interface ReportInput {
  readonly id: ResourceReportId;
  readonly reporter: { readonly id: UserId; readonly schoolId: SchoolId };
  readonly resource: SharedResource;
  readonly reason: string;
  readonly note?: string | null;
  readonly now: Date;
}

/** A report from a teacher who isn't the author; "other" needs a few words. */
export function newReport(input: ReportInput): Result<ResourceReport, ValidationError> {
  const { reporter, resource } = input;
  if (resource.teacherId === reporter.id) return invalid('resource', 'not_allowed');
  if (!(reportReasons as readonly string[]).includes(input.reason)) {
    return invalid('reason', 'not_allowed');
  }
  const note = optionalText('note', input.note, sharingLimits.note);
  if (!note.ok) return note;
  if (input.reason === 'other' && note.value === null) return invalid('note', 'required');
  return ok({
    id: input.id,
    schoolId: reporter.schoolId,
    reporterId: reporter.id,
    resourceId: resource.id,
    reason: input.reason as ReportReason,
    note: note.value,
    createdAt: input.now,
  });
}
