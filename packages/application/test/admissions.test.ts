import { describe, expect, it } from 'vitest';
import {
  rateRules,
  startSampleSchool,
  type ApplicationForm,
  type ApplicationId,
  type User,
} from '@thp/domain';
import {
  CountNewApplications,
  GetAdmissionSetup,
  GetApplication,
  ListApplications,
  NewApplicationLink,
  OpenApplicationForm,
  SaveAdmissionSettings,
  SubmitApplication,
  UpdateApplication,
} from '../src/index.ts';
import { colleagueOf, valueOf } from './classroom.ts';
import { makeWorld, signedUp, type World } from './world.ts';

const forbidden = { ok: false, error: { code: 'forbidden' } };
const notFound = { ok: false, error: { code: 'not_found' } };

const guardian = {
  firstName: 'María',
  middleName: '',
  lastName: 'Rivera',
  email: 'maria@example.com',
  emailConfirm: 'maria@example.com',
  cellPhone: '787-555-0100',
  workPhone: '',
};

const student = {
  firstName: 'Luna',
  middleName: '',
  lastName: 'Rivera',
  birthdate: '2021-05-04',
  gender: 'female',
  grade: 'PK',
  schoolYear: '2027-2028',
  currentSchool: '',
  interests: '',
};

const form = (overrides: Partial<ApplicationForm> = {}): ApplicationForm => ({
  guardian1: guardian,
  guardian2: {
    ...guardian,
    firstName: '',
    lastName: '',
    email: '',
    emailConfirm: '',
    cellPhone: '',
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
  heardDetails: '',
  notes: '',
  consent: true,
  ...overrides,
});

/** The owner runs the school and opens applications for Pre-K and K in 2027-2028. */
async function school() {
  const world = makeWorld();
  const { user: owner } = await signedUp(world);
  const admin = { ...colleagueOf(owner, 'school_admin'), language: 'en' as const };
  await world.users.save(admin);
  const settings = valueOf(
    await new SaveAdmissionSettings(world).execute({
      actor: owner,
      enabled: true,
      grades: ['PK', 'K'],
      schoolYears: ['2027-2028'],
      welcome: 'Welcome, families!',
    }),
  );
  return { world, owner, admin, teacher: colleagueOf(owner), code: settings.code };
}

const submit = (
  world: World,
  code: string,
  overrides: Partial<ApplicationForm> = {},
  extra: Partial<{ address: string | null; trap: string; language: string }> = {},
) =>
  new SubmitApplication(world).execute({
    code,
    address: '203.0.113.9',
    language: 'es',
    trap: '',
    form: form(overrides),
    ...extra,
  });

describe('setting up online applications', () => {
  it('lets whoever runs the school open applications with a link of its own', async () => {
    const s = await school();
    const setup = valueOf(await new GetAdmissionSetup(s.world).execute({ actor: s.owner }));
    expect(setup).toMatchObject({
      enabled: true,
      grades: ['PK', 'K'],
      schoolYears: ['2027-2028'],
      welcome: 'Welcome, families!',
    });
    expect(s.code.length).toBeGreaterThanOrEqual(16);

    expect(valueOf(await new OpenApplicationForm(s.world).execute({ code: s.code }))).toEqual({
      schoolName: 'Mi escuela',
      welcome: 'Welcome, families!',
      grades: ['PK', 'K'],
      schoolYears: ['2027-2028'],
    });
  });

  it('keeps the link when the settings change, and a new link stops the old one', async () => {
    const s = await school();
    const changed = valueOf(
      await new SaveAdmissionSettings(s.world).execute({
        actor: s.owner,
        enabled: true,
        grades: ['K'],
        schoolYears: ['2027-2028'],
        welcome: '',
      }),
    );
    expect(changed.code).toBe(s.code);
    const fresh = valueOf(await new NewApplicationLink(s.world).execute({ actor: s.owner }));
    expect(fresh.code).not.toBe(s.code);
    expect(await new OpenApplicationForm(s.world).execute({ code: s.code })).toEqual(notFound);
    expect((await new OpenApplicationForm(s.world).execute({ code: fresh.code })).ok).toBe(true);
  });

  it('closes the form when applications are turned off', async () => {
    const s = await school();
    valueOf(
      await new SaveAdmissionSettings(s.world).execute({
        actor: s.owner,
        enabled: false,
        grades: ['K'],
        schoolYears: ['2027-2028'],
        welcome: '',
      }),
    );
    expect(await new OpenApplicationForm(s.world).execute({ code: s.code })).toEqual(notFound);
    expect(await submit(s.world, s.code)).toEqual(notFound);
  });

  it('keeps teachers out of the settings', async () => {
    const s = await school();
    expect(await new GetAdmissionSetup(s.world).execute({ actor: s.teacher })).toEqual(forbidden);
    expect(
      await new SaveAdmissionSettings(s.world).execute({
        actor: s.teacher,
        enabled: true,
        grades: ['K'],
        schoolYears: ['2027-2028'],
        welcome: '',
      }),
    ).toEqual(forbidden);
    expect(await new NewApplicationLink(s.world).execute({ actor: s.teacher })).toEqual(forbidden);
  });
});

describe('a family applies', () => {
  it('saves the application and emails the family and the school, without the children’s details', async () => {
    const s = await school();
    expect(valueOf(await submit(s.world, s.code))).toEqual({ received: true });

    const [application] = valueOf(await new ListApplications(s.world).execute({ actor: s.owner }));
    expect(application).toMatchObject({ status: 'new', language: 'es' });
    const sent = s.world.mailer.outbox.map((mail) => [mail.to, mail.subject]).sort();
    expect(sent).toEqual([
      ['ana@school.edu', '[es] notice'],
      ['maria@example.com', '[es] received'],
      [s.admin.email, '[en] notice'],
    ]);
    for (const mail of s.world.mailer.outbox) {
      expect(mail.text).not.toContain('Luna');
      expect(mail.text).not.toContain('2021-05-04');
    }
  });

  it('says which field needs fixing, and saves nothing', async () => {
    const s = await school();
    expect(await submit(s.world, s.code, { students: [{ ...student, grade: '3' }] })).toEqual({
      ok: false,
      error: { field: 'students.0.grade', code: 'not_allowed' },
    });
    expect(valueOf(await new ListApplications(s.world).execute({ actor: s.owner }))).toEqual([]);
  });

  it('quietly drops a form whose hidden trap field a robot filled in', async () => {
    const s = await school();
    expect(valueOf(await submit(s.world, s.code, {}, { trap: 'https://spam.example' }))).toEqual({
      received: true,
    });
    expect(valueOf(await new ListApplications(s.world).execute({ actor: s.owner }))).toEqual([]);
    expect(s.world.mailer.outbox).toEqual([]);
  });

  it('limits applications from one address in a day', async () => {
    const s = await school();
    for (let i = 0; i < rateRules.admissionAddress.limit; i += 1) {
      valueOf(await submit(s.world, s.code));
    }
    expect(await submit(s.world, s.code)).toEqual({ ok: false, error: { code: 'rate_limited' } });
    expect((await submit(s.world, s.code, {}, { address: '198.51.100.7' })).ok).toBe(true);
  });

  it('sends no email from a sample school', async () => {
    const s = await school();
    await s.world.sampleSchools.save(
      startSampleSchool({ schoolId: s.owner.schoolId, now: s.world.clock.now() }),
    );
    valueOf(await submit(s.world, s.code));
    expect(s.world.mailer.outbox).toEqual([]);
  });
});

describe('reviewing applications', () => {
  it('lets whoever runs the school read, note and decide; the dashboard counts new ones', async () => {
    const s = await school();
    valueOf(await submit(s.world, s.code));
    const [made] = valueOf(await new ListApplications(s.world).execute({ actor: s.owner }));
    if (made === undefined) throw new Error('no application');
    expect(await new CountNewApplications(s.world).execute({ actor: s.admin })).toBe(1);
    expect(await new CountNewApplications(s.world).execute({ actor: s.teacher })).toBe(0);

    const opened = valueOf(
      await new GetApplication(s.world).execute({ actor: s.admin, applicationId: made.id }),
    );
    expect(opened.students[0]?.firstName).toBe('Luna');
    const decided = valueOf(
      await new UpdateApplication(s.world).execute({
        actor: s.admin,
        applicationId: made.id,
        status: 'accepted',
        staffNotes: 'Tour on Monday',
      }),
    );
    expect(decided).toMatchObject({ status: 'accepted', staffNotes: 'Tour on Monday' });
    expect(decided.decidedAt).toEqual(s.world.clock.now());
    expect(await new CountNewApplications(s.world).execute({ actor: s.admin })).toBe(0);
  });

  it('keeps applications from teachers and from other schools', async () => {
    const s = await school();
    valueOf(await submit(s.world, s.code));
    const [made] = valueOf(await new ListApplications(s.world).execute({ actor: s.owner }));
    const id = (made?.id ?? 'x') as ApplicationId;
    const read = (actor: User) => new GetApplication(s.world).execute({ actor, applicationId: id });
    expect(await new ListApplications(s.world).execute({ actor: s.teacher })).toEqual(forbidden);
    expect(await read(s.teacher)).toEqual(forbidden);
    const other = await signedUp(s.world, 'other@school.edu');
    expect(await read(other.user)).toEqual(notFound);
    expect(
      await new UpdateApplication(s.world).execute({
        actor: s.teacher,
        applicationId: id,
        status: 'declined',
        staffNotes: '',
      }),
    ).toEqual(forbidden);
  });
});
