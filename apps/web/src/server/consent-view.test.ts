import { describe, expect, it } from 'vitest';
import type { ConsentAnswers } from '@thp/application';
import type {
  ClassId,
  ConsentAnswerId,
  ConsentRequestId,
  SchoolId,
  Student,
  StudentId,
  UserId,
} from '@thp/domain';
import { createTranslator } from '@thp/i18n';
import { consentCsv } from './consent-view.ts';

const schoolId = 'school-1' as SchoolId;
const student = (id: string, firstName: string, lastName: string): Student => ({
  id: id as StudentId,
  schoolId,
  classId: 'class-1' as ClassId,
  firstName,
  lastName,
  studentNumber: null,
  parentEmail: null,
  accommodations: null,
  familyLanguage: null,
});
const ana = student('s-ana', 'Ana', 'Zayas');
const ben = student('s-ben', 'Ben', 'Acosta');
const request = {
  id: 'consent-1' as ConsentRequestId,
  schoolId,
  classId: null,
  authorId: 'u-1' as UserId,
  kind: 'permission' as const,
  title: 'Museum trip',
  details: 'Friday.',
  dueDate: null,
  postedAt: new Date('2026-09-01T12:00:00Z'),
};
const answer = (id: string, decision: 'approved' | 'declined', hour: number) => ({
  id: id as ConsentAnswerId,
  schoolId,
  requestId: request.id,
  studentId: ana.id,
  decision,
  signedName: 'Laura Zayas',
  answeredAt: new Date(Date.UTC(2026, 8, 2, hour)),
});

const found: ConsentAnswers = {
  request,
  rows: [
    { student: ben, className: 'Ciencias 5', latest: null, status: 'waiting' },
    {
      student: ana,
      className: 'Ciencias 5',
      latest: answer('a2', 'declined', 15),
      status: 'declined',
    },
  ],
  counts: { approved: 0, declined: 1, waiting: 1 },
  history: [answer('a1', 'approved', 14), answer('a2', 'declined', 15)],
};

describe('consentCsv', () => {
  it('lists every answer, oldest first, then the students still waiting', () => {
    const when = new Intl.DateTimeFormat('en', {
      dateStyle: 'short',
      timeStyle: 'short',
      timeZone: 'UTC',
    });
    const lines = consentCsv(found, createTranslator('en'), when)
      .replace(/^\uFEFF/u, '')
      .split('\r\n');
    expect(lines).toEqual([
      'Request,Student,Class,Answer,Signed by,Answered',
      'Museum trip,Ana Zayas,Ciencias 5,Approved,Laura Zayas,"9/2/26, 2:00 PM"',
      'Museum trip,Ana Zayas,Ciencias 5,Declined,Laura Zayas,"9/2/26, 3:00 PM"',
      'Museum trip,Ben Acosta,Ciencias 5,Waiting,,',
      '',
    ]);
  });

  it('writes the headers in the person’s language', () => {
    const when = new Intl.DateTimeFormat('es', { dateStyle: 'short', timeZone: 'UTC' });
    expect(consentCsv(found, createTranslator('es'), when)).toContain(
      'Solicitud,Estudiante,Clase,Respuesta,Firmado por,Respondido',
    );
  });
});
