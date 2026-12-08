import { describe, expect, it } from 'vitest';
import type { ClassId, SchoolId, StudentId, UserId } from '../shared/ids.ts';
import { errorOf, valueOf } from '../test-support.ts';
import {
  consentCounts,
  consentStatus,
  createConsentAnswer,
  createConsentRequest,
  latestAnswer,
  maxConsentDetailsLength,
  maxSignedNameLength,
  mayPostConsent,
  mayRemoveConsent,
  type ConsentAnswer,
  type ConsentAnswerId,
  type ConsentRequestId,
} from './consent.ts';

const schoolId = 'school-1' as SchoolId;
const admin = { id: 'admin-1' as UserId, managesSchool: true };
const teacher = { id: 'teacher-1' as UserId, managesSchool: false };
const at = new Date('2026-12-08T15:00:00Z');

const request = (overrides: Partial<Parameters<typeof createConsentRequest>[0]> = {}) =>
  createConsentRequest({
    id: 'consent-1' as ConsentRequestId,
    schoolId,
    classId: null,
    authorId: admin.id,
    kind: 'permission',
    title: '  Museum trip ',
    details: ' We visit the science museum on Friday. ',
    dueDate: '2026-12-11',
    postedAt: at,
    ...overrides,
  });

const answer = (overrides: Partial<Parameters<typeof createConsentAnswer>[0]> = {}) =>
  createConsentAnswer({
    id: 'answer-1' as ConsentAnswerId,
    schoolId,
    requestId: 'consent-1' as ConsentRequestId,
    studentId: 'student-1' as StudentId,
    decision: 'approved',
    signedName: '  Ana Rivera ',
    answeredAt: at,
    ...overrides,
  });

describe('a consent request', () => {
  it('keeps the trimmed title and details, its kind and the answer-by date', () => {
    expect(valueOf(request())).toEqual({
      id: 'consent-1',
      schoolId,
      classId: null,
      authorId: admin.id,
      kind: 'permission',
      title: 'Museum trip',
      details: 'We visit the science museum on Friday.',
      dueDate: '2026-12-11',
      postedAt: at,
    });
  });

  it('may have no answer-by date', () => {
    expect(valueOf(request({ dueDate: '  ' })).dueDate).toBeNull();
  });

  it('needs a title, details, a known kind and a real date', () => {
    expect(errorOf(request({ title: ' ' }))).toEqual({ field: 'title', code: 'required' });
    expect(errorOf(request({ details: '' }))).toEqual({ field: 'details', code: 'required' });
    expect(errorOf(request({ details: 'x'.repeat(maxConsentDetailsLength + 1) }))).toEqual({
      field: 'details',
      code: 'too_long',
    });
    expect(errorOf(request({ kind: 'payment' }))).toEqual({ field: 'kind', code: 'not_allowed' });
    expect(errorOf(request({ dueDate: '2026-02-30' }))).toEqual({
      field: 'dueDate',
      code: 'invalid_format',
    });
  });

  it('may be posted to the whole school only by whoever runs it, and to a class by its teacher', () => {
    expect(mayPostConsent(admin, { kind: 'school' })).toBe(true);
    expect(mayPostConsent(teacher, { kind: 'school' })).toBe(false);
    expect(mayPostConsent(teacher, { kind: 'class', teacherId: teacher.id })).toBe(true);
    expect(mayPostConsent(teacher, { kind: 'class', teacherId: 'other' as UserId })).toBe(false);
  });

  it('may be removed by its author or whoever runs the school', () => {
    const mine = valueOf(request({ authorId: teacher.id, classId: 'class-a' as ClassId }));
    expect(mayRemoveConsent(teacher, mine)).toBe(true);
    expect(mayRemoveConsent(admin, mine)).toBe(true);
    expect(mayRemoveConsent(teacher, valueOf(request()))).toBe(false);
  });
});

describe('a family’s answer', () => {
  it('keeps the decision and the name the family typed as their signature', () => {
    expect(valueOf(answer())).toEqual({
      id: 'answer-1',
      schoolId,
      requestId: 'consent-1',
      studentId: 'student-1',
      decision: 'approved',
      signedName: 'Ana Rivera',
      answeredAt: at,
    });
  });

  it('needs a typed name and a yes or no', () => {
    expect(errorOf(answer({ signedName: '   ' }))).toEqual({
      field: 'signedName',
      code: 'required',
    });
    expect(errorOf(answer({ signedName: 'x'.repeat(maxSignedNameLength + 1) }))).toEqual({
      field: 'signedName',
      code: 'too_long',
    });
    expect(errorOf(answer({ decision: 'maybe' }))).toEqual({
      field: 'decision',
      code: 'not_allowed',
    });
  });
});

describe('the status of a request for one student', () => {
  const answered = (id: string, decision: string, minutes: number): ConsentAnswer =>
    valueOf(
      answer({
        id: id as ConsentAnswerId,
        decision,
        answeredAt: new Date(at.getTime() + minutes * 60_000),
      }),
    );

  it('is the newest answer, so a family can change their mind', () => {
    const yes = answered('a1', 'approved', 0);
    const no = answered('a2', 'declined', 5);
    expect(latestAnswer([no, yes])).toEqual(no);
    expect(consentStatus(latestAnswer([yes, no]))).toBe('declined');
  });

  it('is waiting when the family has not answered', () => {
    expect(latestAnswer([])).toBeNull();
    expect(consentStatus(null)).toBe('waiting');
  });

  it('adds up to how many approved, declined and are still waiting', () => {
    expect(consentCounts(['approved', 'waiting', 'approved', 'declined'])).toEqual({
      approved: 2,
      declined: 1,
      waiting: 1,
    });
  });
});
