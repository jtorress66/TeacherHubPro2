import {
  mayPostAnnouncement,
  type AnnouncementAudience,
  type Poster,
} from '../school-news/announcement.ts';
import type { ClassId, Id, SchoolId, StudentId, UserId } from '../shared/ids.ts';
import { parseLocalDate, type LocalDate } from '../shared/local-date.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, requiredText, type ValidationError } from '../shared/validation.ts';

export type ConsentRequestId = Id<'ConsentRequest'>;
export type ConsentAnswerId = Id<'ConsentAnswer'>;

export const maxConsentTitleLength = 150;
export const maxConsentDetailsLength = 3000;
export const maxSignedNameLength = 100;

/** What a request asks: a permission (a trip, photos), data or AI use, or anything else. */
export const consentKinds = ['permission', 'data_consent', 'ai_use', 'other'] as const;
export type ConsentKind = (typeof consentKinds)[number];

export const consentDecisions = ['approved', 'declined'] as const;
export type ConsentDecision = (typeof consentDecisions)[number];

export type ConsentStatus = ConsentDecision | 'waiting';

const isOneOf = <T extends string>(values: readonly T[], value: string): value is T =>
  (values as readonly string[]).includes(value);

/**
 * A question for families that needs a yes or no: the whole school's (no class) or one class's.
 * Families answer in their portal; the request and every answer are kept as the record.
 */
export interface ConsentRequest {
  readonly id: ConsentRequestId;
  readonly schoolId: SchoolId;
  readonly classId: ClassId | null;
  readonly authorId: UserId;
  readonly kind: ConsentKind;
  readonly title: string;
  readonly details: string;
  /** The day families are asked to answer by; null when there is none. */
  readonly dueDate: LocalDate | null;
  readonly postedAt: Date;
}

export function createConsentRequest(input: {
  readonly id: ConsentRequestId;
  readonly schoolId: SchoolId;
  readonly classId: ClassId | null;
  readonly authorId: UserId;
  readonly kind: string;
  readonly title: string;
  readonly details: string;
  readonly dueDate: string | null;
  readonly postedAt: Date;
}): Result<ConsentRequest, ValidationError> {
  if (!isOneOf(consentKinds, input.kind)) return invalid('kind', 'not_allowed');
  const title = requiredText('title', input.title, maxConsentTitleLength);
  if (!title.ok) return title;
  const details = requiredText('details', input.details, maxConsentDetailsLength);
  if (!details.ok) return details;
  const day = input.dueDate?.trim() ?? '';
  const dueDate = day === '' ? ok(null) : parseLocalDate('dueDate', day);
  if (!dueDate.ok) return dueDate;
  return ok({
    id: input.id,
    schoolId: input.schoolId,
    classId: input.classId,
    authorId: input.authorId,
    kind: input.kind,
    title: title.value,
    details: details.value,
    dueDate: dueDate.value,
    postedAt: input.postedAt,
  });
}

/** Whoever runs the school asks every family; a teacher asks only a class they teach. */
export const mayPostConsent = (poster: Poster, audience: AnnouncementAudience): boolean =>
  mayPostAnnouncement(poster, audience);

/** The author or whoever runs the school may delete a request (with its answers). */
export const mayRemoveConsent = (poster: Poster, request: ConsentRequest): boolean =>
  poster.managesSchool || request.authorId === poster.id;

/**
 * One family's answer for one student on the roster. The name they type is their signature.
 * A family may answer again (to change their mind); the newest answer counts, and all are kept.
 */
export interface ConsentAnswer {
  readonly id: ConsentAnswerId;
  readonly schoolId: SchoolId;
  readonly requestId: ConsentRequestId;
  readonly studentId: StudentId;
  readonly decision: ConsentDecision;
  readonly signedName: string;
  readonly answeredAt: Date;
}

export function createConsentAnswer(input: {
  readonly id: ConsentAnswerId;
  readonly schoolId: SchoolId;
  readonly requestId: ConsentRequestId;
  readonly studentId: StudentId;
  readonly decision: string;
  readonly signedName: string;
  readonly answeredAt: Date;
}): Result<ConsentAnswer, ValidationError> {
  if (!isOneOf(consentDecisions, input.decision)) return invalid('decision', 'not_allowed');
  const signedName = requiredText('signedName', input.signedName, maxSignedNameLength);
  if (!signedName.ok) return signedName;
  return ok({
    id: input.id,
    schoolId: input.schoolId,
    requestId: input.requestId,
    studentId: input.studentId,
    decision: input.decision,
    signedName: signedName.value,
    answeredAt: input.answeredAt,
  });
}

/** The newest of a student's answers to one request: the one that counts. */
export const latestAnswer = (answers: readonly ConsentAnswer[]): ConsentAnswer | null =>
  [...answers].sort((a, b) => b.answeredAt.getTime() - a.answeredAt.getTime())[0] ?? null;

export const consentStatus = (latest: ConsentAnswer | null): ConsentStatus =>
  latest?.decision ?? 'waiting';

export type ConsentCounts = Readonly<Record<ConsentStatus, number>>;

export function consentCounts(statuses: readonly ConsentStatus[]): ConsentCounts {
  const counts = { approved: 0, declined: 0, waiting: 0 };
  for (const status of statuses) counts[status] += 1;
  return counts;
}

/** Whether a request asks this student's family: a whole-school request, or one to their class. */
export const asksFamilyOf = (
  request: Pick<ConsentRequest, 'classId'>,
  student: { readonly classId: ClassId },
): boolean => request.classId === null || request.classId === student.classId;

/**
 * Whether a student's family agrees to one kind of request. A newest "no" to any request of that
 * kind for them always wins. Opting in also needs a newest "yes" to one; opting out needs nothing.
 */
export function familyAgrees(
  rule: 'opt_in' | 'opt_out',
  kind: ConsentKind,
  student: { readonly id: StudentId; readonly classId: ClassId },
  requests: readonly ConsentRequest[],
  answers: readonly ConsentAnswer[],
): boolean {
  const statuses = requests
    .filter((request) => request.kind === kind && asksFamilyOf(request, student))
    .map((request) =>
      consentStatus(
        latestAnswer(
          answers.filter((a) => a.requestId === request.id && a.studentId === student.id),
        ),
      ),
    );
  if (statuses.includes('declined')) return false;
  return rule === 'opt_out' || statuses.includes('approved');
}
