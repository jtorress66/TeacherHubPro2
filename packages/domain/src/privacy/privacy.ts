import { declinedRetentionDays, enrolledRetentionDays } from '../admissions/admissions.ts';
import { linkLifetimeDays } from '../assignments/student-link.ts';
import { studyHelperLimits } from '../learning/study-helper.ts';
import { deletionHoldDays } from '../schools/school-deletion.ts';
import type { ClassId, SchoolId, StudentId, UserId } from '../shared/ids.ts';
import { localDateIn, type LocalDate } from '../shared/local-date.ts';

/** The student records whose opening the access log keeps. */
export const recordViewKinds = [
  'student_record',
  'learning_profile',
  'support_plans',
  'report_card',
] as const;
export type RecordViewKind = (typeof recordViewKinds)[number];

/**
 * Someone opened a student's record. Only who, which student and class, which record and when:
 * never a grade, note or anything else from the record. Kept once per person, student and day.
 */
export interface RecordView {
  readonly schoolId: SchoolId;
  readonly viewerId: UserId;
  readonly studentId: StudentId;
  readonly classId: ClassId;
  readonly kind: RecordViewKind;
  readonly day: LocalDate;
  readonly at: Date;
}

/** The day a view counts on: the same for everyone in the school, whatever their time zone. */
export const recordViewDay = (at: Date): LocalDate => localDateIn(at, 'UTC');

/** The most access-log entries a page or download lists, newest first. */
export const maxListedRecordViews = 500;

/** How a kind of data ends: deleted, or (for a link) it stops opening. */
export type RetentionEnd = 'deleted' | 'expires';

export interface RetentionRule {
  readonly id:
    | 'study_helper_chats'
    | 'declined_applications'
    | 'enrolled_applications'
    | 'student_links'
    | 'deleted_school';
  readonly days: number;
  readonly ends: RetentionEnd;
}

/**
 * What the app keeps and for how long, read from the rules it enforces, so the privacy center can
 * never show a period the app does not keep to.
 */
export const retentionRules: readonly RetentionRule[] = [
  { id: 'study_helper_chats', days: studyHelperLimits.retentionDays, ends: 'deleted' },
  { id: 'declined_applications', days: declinedRetentionDays, ends: 'deleted' },
  { id: 'enrolled_applications', days: enrolledRetentionDays, ends: 'deleted' },
  { id: 'student_links', days: linkLifetimeDays, ends: 'expires' },
  { id: 'deleted_school', days: deletionHoldDays, ends: 'deleted' },
];
