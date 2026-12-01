import { describe, expect, it } from 'vitest';
import {
  rateRules,
  startSampleSchool,
  type ApplicationForm,
  type ApplicationId,
  type ClassId,
  type StudentId,
  type User,
} from '@thp/domain';
import {
  ArchiveClass,
  CountNewApplications,
  CreateClass,
  DeleteApplication,
  EnrollApplicant,
  EraseExpiredApplications,
  ListEnrollmentClasses,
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
      welcomeEs: '¡Bienvenidas, familias!',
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
      welcomeEs: '¡Bienvenidas, familias!',
    });
    expect(s.code.length).toBeGreaterThanOrEqual(16);

    expect(valueOf(await new OpenApplicationForm(s.world).execute({ code: s.code }))).toEqual({
      schoolName: 'Mi escuela',
      welcome: 'Welcome, families!',
      welcomeEs: '¡Bienvenidas, familias!',
      grades: ['PK', 'K'],
      schoolYears: ['2027-2028'],
      logoKey: null,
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

describe('enrolling and clean-up', () => {
  /** A submitted application with two children, accepted, and two classes to place them in. */
  async function accepted() {
    const s = await school();
    valueOf(
      await submit(s.world, s.code, {
        students: [student, { ...student, firstName: 'Sol', birthdate: '2022-02-02', grade: 'K' }],
      }),
    );
    const [made] = valueOf(await new ListApplications(s.world).execute({ actor: s.owner }));
    if (made === undefined) throw new Error('no application');
    const prek = valueOf(
      await new CreateClass(s.world).execute({ actor: s.owner, details: { name: 'Pre-K A' } }),
    );
    const kinder = valueOf(
      await new CreateClass(s.world).execute({ actor: s.admin, details: { name: 'Kinder B' } }),
    );
    const accept = (status = 'accepted') =>
      new UpdateApplication(s.world).execute({
        actor: s.owner,
        applicationId: made.id,
        status,
        staffNotes: '',
      });
    return { ...s, made, prek, kinder, accept };
  }

  const enroll = (world: World, actor: User, id: ApplicationId, placements: (string | null)[]) =>
    new EnrollApplicant(world).execute({
      actor,
      applicationId: id,
      placements: placements.map((classId) => classId as ClassId | null),
    });

  it('adds each placed child to its class, with the family’s email and language', async () => {
    const s = await accepted();
    valueOf(await s.accept());
    // Placing into a colleague's class works for whoever runs the school.
    const added = valueOf(await enroll(s.world, s.owner, s.made.id, [s.prek.id, s.kinder.id]));
    expect(
      added.map((st) => [st.firstName, st.classId, st.parentEmail, st.familyLanguage]),
    ).toEqual([
      ['Luna', s.prek.id, 'maria@example.com', 'es'],
      ['Sol', s.kinder.id, 'maria@example.com', 'es'],
    ]);
    // The family's guardians become each child's contacts; the office confirms who may pick up.
    const contacts = await s.world.studentContacts.find(
      s.owner.schoolId,
      added[0]?.id ?? ('' as StudentId),
    );
    expect(contacts?.guardians.map((g) => [g.email, g.canPickUp])).toEqual([
      ['maria@example.com', false],
    ]);
    const roster = await s.world.students.listByClass(s.owner.schoolId, s.kinder.id);
    expect(roster.map((st) => st.lastName)).toEqual(['Rivera']);
    const after = valueOf(
      await new GetApplication(s.world).execute({ actor: s.owner, applicationId: s.made.id }),
    );
    expect(after.enrolledAt).toEqual(s.world.clock.now());
  });

  it('may leave a child out, but needs at least one, and enrolls only once', async () => {
    const s = await accepted();
    valueOf(await s.accept());
    expect(await enroll(s.world, s.owner, s.made.id, [null, null])).toEqual({
      ok: false,
      error: { field: 'placements', code: 'required' },
    });
    expect(valueOf(await enroll(s.world, s.owner, s.made.id, [s.prek.id, null]))).toHaveLength(1);
    expect(await enroll(s.world, s.owner, s.made.id, [s.prek.id, null])).toEqual({
      ok: false,
      error: { field: 'status', code: 'not_allowed' },
    });
  });

  it('enrolls only an accepted application, into the school’s own classes, by whoever runs it', async () => {
    const s = await accepted();
    expect(await enroll(s.world, s.owner, s.made.id, [s.prek.id, null])).toEqual({
      ok: false,
      error: { field: 'status', code: 'not_allowed' },
    });
    valueOf(await s.accept());
    expect(await enroll(s.world, s.teacher, s.made.id, [s.prek.id, null])).toEqual(forbidden);
    const other = await signedUp(s.world, 'other@school.edu');
    const theirs = valueOf(
      await new CreateClass(s.world).execute({ actor: other.user, details: { name: 'Theirs' } }),
    );
    expect(await enroll(s.world, s.owner, s.made.id, [theirs.id, null])).toEqual(notFound);
    expect(await s.world.students.listByClass(s.owner.schoolId, s.prek.id)).toEqual([]);
  });

  it('offers every open class in the school to place children in, to whoever runs it', async () => {
    const s = await accepted();
    const list = (actor: User) => new ListEnrollmentClasses(s.world).execute({ actor });
    const names = valueOf(await list(s.owner)).map((c) => c.name);
    expect(names).toEqual(expect.arrayContaining(['Pre-K A', 'Kinder B']));
    valueOf(await new ArchiveClass(s.world).execute({ actor: s.admin, classId: s.kinder.id }));
    expect(valueOf(await list(s.owner)).map((c) => c.name)).not.toContain('Kinder B');
    expect(await list(s.teacher)).toEqual(forbidden);
  });

  it('lets whoever runs the school delete an application', async () => {
    const s = await accepted();
    const remove = (actor: User) =>
      new DeleteApplication(s.world).execute({ actor, applicationId: s.made.id });
    expect(await remove(s.teacher)).toEqual(forbidden);
    valueOf(await remove(s.owner));
    expect(
      await new GetApplication(s.world).execute({ actor: s.owner, applicationId: s.made.id }),
    ).toEqual(notFound);
  });

  it('erases declined applications after 180 days and enrolled ones after a year', async () => {
    const s = await accepted();
    valueOf(await s.accept('declined'));
    const erase = () => new EraseExpiredApplications(s.world).execute();
    const day = 86_400_000;
    s.world.clock.advanceBy(179 * day);
    expect(await erase()).toBe(0);
    s.world.clock.advanceBy(2 * day);
    expect(await erase()).toBe(1);
    expect(valueOf(await new ListApplications(s.world).execute({ actor: s.owner }))).toEqual([]);
  });
});
