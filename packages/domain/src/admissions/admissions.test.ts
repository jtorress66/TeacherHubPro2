import { describe, expect, it } from 'vitest';
import type { SchoolId } from '../shared/ids.ts';
import { valueOf } from '../test-support.ts';
import {
  applicationExpiresAt,
  changeApplicationStatus,
  declinedRetentionDays,
  enrolledRetentionDays,
  markEnrolled,
  createAdmissionSettings,
  createApplication,
  maxApplicants,
  welcomeFor,
  type AdmissionSettings,
  type ApplicationForm,
  type ApplicationId,
} from './admissions.ts';

const schoolId = 'school-1' as SchoolId;
const at = new Date('2026-12-01T15:00:00Z');

const settings: AdmissionSettings = valueOf(
  createAdmissionSettings({
    schoolId,
    enabled: true,
    code: 'k7f3abc',
    grades: ['PK', 'K', '1'],
    schoolYears: ['2027-2028'],
    welcome: '  Thank you for your interest! ',
    welcomeEs: ' ¡Gracias por su interés! ',
    updatedAt: at,
  }),
);

const student = {
  firstName: 'Luna',
  middleName: '',
  lastName: 'Rivera',
  birthdate: '2021-05-04',
  gender: 'female',
  grade: 'PK',
  schoolYear: '2027-2028',
  currentSchool: '',
  interests: 'Drawing',
};

const form = (overrides: Partial<ApplicationForm> = {}): ApplicationForm => ({
  guardian1: {
    firstName: ' María ',
    middleName: '',
    lastName: 'Rivera',
    email: 'maria@example.com',
    emailConfirm: 'maria@example.com',
    cellPhone: '787-555-0100',
    workPhone: '',
  },
  guardian2: {
    firstName: '',
    middleName: '',
    lastName: '',
    email: '',
    emailConfirm: '',
    cellPhone: '',
    workPhone: '',
  },
  address: {
    street: 'Calle Luna 12',
    city: 'San Juan',
    region: 'PR',
    postalCode: '00901',
    country: 'Puerto Rico',
    homePhone: '787-555-0101',
  },
  students: [student],
  heardFrom: 'friend',
  heardDetails: 'The Ortiz family',
  notes: '',
  consent: true,
  ...overrides,
});

const apply = (overrides: Partial<ApplicationForm> = {}) =>
  createApplication({
    id: 'app-1' as ApplicationId,
    settings,
    form: form(overrides),
    language: 'es',
    submittedAt: at,
  });

describe('admission settings', () => {
  it('keeps the grades and school years offered, and trimmed welcomes in English and Spanish', () => {
    expect(settings).toEqual({
      schoolId,
      enabled: true,
      code: 'k7f3abc',
      grades: ['PK', 'K', '1'],
      schoolYears: ['2027-2028'],
      welcome: 'Thank you for your interest!',
      welcomeEs: '¡Gracias por su interés!',
      updatedAt: at,
    });
  });

  it('leaves out a blank Spanish welcome, and limits its length', () => {
    const base = { ...settings, grades: ['K'], welcome: '' };
    expect(valueOf(createAdmissionSettings({ ...base, welcomeEs: '  ' })).welcomeEs).toBeNull();
    expect(createAdmissionSettings({ ...base, welcomeEs: 'x'.repeat(501) })).toEqual({
      ok: false,
      error: { field: 'welcomeEs', code: 'too_long' },
    });
  });

  it('shows Spanish readers the Spanish welcome, and everyone else the English one', () => {
    const both = { welcome: 'Welcome!', welcomeEs: '¡Bienvenidos!' };
    expect(welcomeFor(both, 'es')).toBe('¡Bienvenidos!');
    expect(welcomeFor(both, 'en')).toBe('Welcome!');
    expect(welcomeFor(both, 'fr')).toBe('Welcome!');
    // With only one written, every family sees that one.
    expect(welcomeFor({ welcome: 'Welcome!', welcomeEs: null }, 'es')).toBe('Welcome!');
    expect(welcomeFor({ welcome: null, welcomeEs: '¡Bienvenidos!' }, 'de')).toBe('¡Bienvenidos!');
    expect(welcomeFor({ welcome: null, welcomeEs: null }, 'en')).toBeNull();
  });

  it('needs at least one grade and one school year like 2027-2028', () => {
    const base = { schoolId, enabled: true, code: 'c', welcome: '', updatedAt: at };
    expect(createAdmissionSettings({ ...base, grades: [], schoolYears: ['2027-2028'] })).toEqual({
      ok: false,
      error: { field: 'grades', code: 'required' },
    });
    expect(
      createAdmissionSettings({ ...base, grades: ['13'], schoolYears: ['2027-2028'] }),
    ).toEqual({ ok: false, error: { field: 'grades', code: 'invalid_format' } });
    expect(createAdmissionSettings({ ...base, grades: ['K'], schoolYears: ['2027-2029'] })).toEqual(
      {
        ok: false,
        error: { field: 'schoolYears', code: 'invalid_format' },
      },
    );
    expect(createAdmissionSettings({ ...base, grades: ['K'], schoolYears: [] })).toEqual({
      ok: false,
      error: { field: 'schoolYears', code: 'required' },
    });
  });
});

describe('createApplication', () => {
  it('keeps a new application with trimmed fields; a blank second guardian is none', () => {
    const made = valueOf(apply());
    expect(made).toMatchObject({
      id: 'app-1',
      schoolId,
      status: 'new',
      language: 'es',
      submittedAt: at,
      decidedAt: null,
      staffNotes: null,
      heardFrom: 'friend',
      heardDetails: 'The Ortiz family',
      notes: null,
    });
    expect(made.guardians).toEqual([
      {
        firstName: 'María',
        middleName: null,
        lastName: 'Rivera',
        email: 'maria@example.com',
        cellPhone: '787-555-0100',
        workPhone: null,
      },
    ]);
    expect(made.students).toEqual([
      {
        firstName: 'Luna',
        middleName: null,
        lastName: 'Rivera',
        birthdate: '2021-05-04',
        gender: 'female',
        grade: 'PK',
        schoolYear: '2027-2028',
        currentSchool: null,
        interests: 'Drawing',
      },
    ]);
  });

  it('names the field that needs fixing', () => {
    const g1 = form().guardian1;
    expect(apply({ guardian1: { ...g1, firstName: '' } })).toEqual({
      ok: false,
      error: { field: 'guardian1.firstName', code: 'required' },
    });
    expect(apply({ guardian1: { ...g1, emailConfirm: 'maria@exampel.com' } })).toEqual({
      ok: false,
      error: { field: 'guardian1.emailConfirm', code: 'not_allowed' },
    });
    expect(apply({ guardian2: { ...form().guardian2, firstName: 'José' } })).toEqual({
      ok: false,
      error: { field: 'guardian2.lastName', code: 'required' },
    });
    expect(apply({ address: { ...form().address, homePhone: 'call me' } })).toEqual({
      ok: false,
      error: { field: 'address.homePhone', code: 'invalid_format' },
    });
    expect(apply({ consent: false })).toEqual({
      ok: false,
      error: { field: 'consent', code: 'required' },
    });
  });

  it('takes only the grades and school years the school offers, and real birthdates', () => {
    expect(apply({ students: [{ ...student, grade: '5' }] })).toEqual({
      ok: false,
      error: { field: 'students.0.grade', code: 'not_allowed' },
    });
    expect(apply({ students: [student, { ...student, schoolYear: '2026-2027' }] })).toEqual({
      ok: false,
      error: { field: 'students.1.schoolYear', code: 'not_allowed' },
    });
    expect(apply({ students: [{ ...student, birthdate: '2027-01-01' }] })).toEqual({
      ok: false,
      error: { field: 'students.0.birthdate', code: 'out_of_range' },
    });
    expect(apply({ students: [{ ...student, gender: 'robot' }] })).toEqual({
      ok: false,
      error: { field: 'students.0.gender', code: 'invalid_format' },
    });
  });

  it('takes one to five students', () => {
    expect(apply({ students: [] })).toEqual({
      ok: false,
      error: { field: 'students', code: 'required' },
    });
    expect(apply({ students: Array.from({ length: maxApplicants + 1 }, () => student) })).toEqual({
      ok: false,
      error: { field: 'students', code: 'too_long' },
    });
  });

  it('refuses a school that is not taking applications', () => {
    expect(
      createApplication({
        id: 'app-1' as ApplicationId,
        settings: { ...settings, enabled: false },
        form: form(),
        language: 'en',
        submittedAt: at,
      }),
    ).toEqual({ ok: false, error: { field: 'school', code: 'not_allowed' } });
  });
});

describe('changeApplicationStatus', () => {
  it('records when an application is decided, and keeps staff notes', () => {
    const later = new Date('2026-12-05T10:00:00Z');
    const made = valueOf(apply());
    expect(
      valueOf(changeApplicationStatus(made, 'in_review', '  Call on Monday ', later)),
    ).toMatchObject({
      status: 'in_review',
      decidedAt: null,
      staffNotes: 'Call on Monday',
    });
    expect(valueOf(changeApplicationStatus(made, 'declined', '', later))).toMatchObject({
      status: 'declined',
      decidedAt: later,
      staffNotes: null,
    });
    expect(changeApplicationStatus(made, 'lost', '', later)).toEqual({
      ok: false,
      error: { field: 'status', code: 'invalid_format' },
    });
  });
});

describe('enrolling', () => {
  const later = new Date('2026-12-05T10:00:00Z');

  it('marks an accepted application as enrolled, once', () => {
    const accepted = valueOf(changeApplicationStatus(valueOf(apply()), 'accepted', '', later));
    const enrolled = valueOf(markEnrolled(accepted, later));
    expect(enrolled.enrolledAt).toEqual(later);
    expect(markEnrolled(enrolled, later)).toEqual({
      ok: false,
      error: { field: 'status', code: 'not_allowed' },
    });
  });

  it('enrolls only an accepted application, and keeps an enrolled one accepted', () => {
    const fresh = valueOf(apply());
    expect(fresh.enrolledAt).toBeNull();
    expect(markEnrolled(fresh, later)).toEqual({
      ok: false,
      error: { field: 'status', code: 'not_allowed' },
    });
    const accepted = valueOf(changeApplicationStatus(fresh, 'accepted', '', later));
    const enrolled = valueOf(markEnrolled(accepted, later));
    expect(changeApplicationStatus(enrolled, 'declined', '', later)).toEqual({
      ok: false,
      error: { field: 'status', code: 'not_allowed' },
    });
    expect(
      valueOf(changeApplicationStatus(enrolled, 'accepted', 'Placed in K', later)).staffNotes,
    ).toBe('Placed in K');
  });
});

describe('applicationExpiresAt', () => {
  const day = 86_400_000;
  const decided = new Date('2026-12-05T10:00:00Z');

  it('keeps a declined application 180 days after the decision', () => {
    const declined = valueOf(changeApplicationStatus(valueOf(apply()), 'declined', '', decided));
    expect(applicationExpiresAt(declined)).toEqual(
      new Date(decided.getTime() + declinedRetentionDays * day),
    );
  });

  it('keeps an enrolled application one year after enrolling', () => {
    const accepted = valueOf(changeApplicationStatus(valueOf(apply()), 'accepted', '', decided));
    const enrolled = valueOf(markEnrolled(accepted, decided));
    expect(applicationExpiresAt(enrolled)).toEqual(
      new Date(decided.getTime() + enrolledRetentionDays * day),
    );
  });

  it('keeps an application still being decided, or accepted and not yet enrolled', () => {
    expect(applicationExpiresAt(valueOf(apply()))).toBeNull();
    const accepted = valueOf(changeApplicationStatus(valueOf(apply()), 'accepted', '', decided));
    expect(applicationExpiresAt(accepted)).toBeNull();
  });
});
