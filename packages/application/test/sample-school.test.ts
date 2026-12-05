import { describe, expect, it } from 'vitest';
import {
  prepWeekAiTries,
  rateRules,
  sampleAiTries,
  startSampleSchool,
  type User,
} from '@thp/domain';
import {
  FakeCanvaAuthorization,
  FakeClassroomAuthorization,
  FakeMicrosoftAuthorization,
  FakeSecretCipher,
  InMemoryCanvaConnectionRepository,
  InMemoryMicrosoftConnectionRepository,
  InMemoryPasswordTokenRepository,
} from '@thp/testing';
import {
  checkAiAccess,
  CreateClass,
  EmailPortalLink,
  EraseEndedSampleSchools,
  FinishCanvaConnect,
  FinishClassroomConnect,
  FinishMicrosoftConnect,
  GetClass,
  GetSampleSchool,
  ListClasses,
  PublishPrepBatch,
  SendPasswordLink,
  SkipUndeliverableMail,
  StartCheckout,
  StartSampleSchool,
} from '../src/index.ts';
import { valueOf } from './classroom.ts';
import { readyBatch } from './prep-setup.ts';
import { sampleText } from './sample-text.ts';
import { makeWorld, signedUp, type World } from './world.ts';

const visitor = {
  address: '203.0.113.5',
  language: 'es',
  schoolName: 'Escuela Riverside',
  teacherName: 'Maestra de muestra',
  text: sampleText,
  news: {
    title: 'Bienvenidas, familias',
    body: 'Este es un anuncio de muestra.',
    noSchool: 'Día de capacitación',
    event: 'Feria de ciencias',
    lunch: ['Arroz con habichuelas', 'Pasta', 'Tacos', 'Sopa de pollo', 'Pizza'],
  },
  timeZone: 'America/Puerto_Rico',
  userAgent: 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/130.0',
};

const start = (world: World, address: string | null = visitor.address) =>
  new StartSampleSchool(world).execute({ ...visitor, address });

const sampleFailure = { ok: false, error: { code: 'sample_school' } };

/** A real teacher whose school is then turned into a sample school. */
async function teacherInSample(world: World): Promise<User> {
  const { user } = await signedUp(world);
  await world.sampleSchools.save(
    startSampleSchool({ schoolId: user.schoolId, now: world.clock.now() }),
  );
  return user;
}

describe('StartSampleSchool', () => {
  it('adds a school announcement and two school calendar days for the visitor to see', async () => {
    const world = makeWorld();

    const { school, user } = valueOf(await start(world));

    const posts = await world.announcements.listBySchool(school.id);
    expect(posts.map((p) => [p.title, p.body, p.classId, p.authorId, p.emailFamilies])).toEqual([
      ['Bienvenidas, familias', 'Este es un anuncio de muestra.', null, user.id, false],
    ]);
    // Today is 2026-09-01 in Puerto Rico.
    const events = await world.schoolEvents.listBySchool(school.id);
    expect(events.map((e) => [e.kind, e.title, e.startDate, e.endDate])).toEqual([
      ['no_school', 'Día de capacitación', '2026-09-11', '2026-09-11'],
      ['event', 'Feria de ciencias', '2026-09-15', '2026-09-15'],
    ]);
    const lunch = await world.lunchMenus.listBySchool(school.id);
    expect(lunch.map((day) => [day.date, day.menu])).toEqual([
      ['2026-08-31', 'Arroz con habichuelas'],
      ['2026-09-01', 'Pasta'],
      ['2026-09-02', 'Tacos'],
      ['2026-09-03', 'Sopa de pollo'],
      ['2026-09-04', 'Pizza'],
    ]);
  });

  it('opens a made-up school for 24 hours, in the visitor’s language, with the sample class', async () => {
    const world = makeWorld();

    const started = valueOf(await start(world));

    expect(started.school.name).toBe('Escuela Riverside');
    expect(started.user).toMatchObject({
      name: 'Maestra de muestra',
      language: 'es',
      role: 'teacher',
      emailConfirmedAt: world.clock.now(),
    });
    expect(started.user.email).toMatch(/@sample\.invalid$/u);
    expect(started.sample).toEqual({
      schoolId: started.school.id,
      startedAt: world.clock.now(),
      endsAt: new Date('2026-09-02T08:00:00.000Z'),
      aiTriesUsed: 0,
    });
    expect(await world.sampleSchools.find(started.school.id)).toEqual(started.sample);
    const classes = await new ListClasses(world).execute({ actor: started.user });
    expect(classes.map((c) => [c.name, c.sample])).toEqual([[sampleText.className, true]]); // A made-up visitor teacher is not a lead.
    expect(await world.leads.search({ limit: 10 })).toEqual([]);
  });

  it('signs the visitor in until the sample school ends, with AI tools open', async () => {
    const world = makeWorld();

    const started = valueOf(await start(world));

    const session = await world.sessions.findByTokenHash(
      await world.tokenHasher.hash(started.token),
    );
    expect(session).toMatchObject({ userId: started.user.id, expiresAt: started.sample.endsAt });
    expect(await checkAiAccess(world, started.user)).toEqual({ ok: true, value: true });
  });

  it('sends no email', async () => {
    const world = makeWorld();

    valueOf(await start(world));

    expect(world.mailer.outbox).toEqual([]);
  });

  it('allows three a day from one address', async () => {
    const world = makeWorld();
    for (let i = 0; i < rateRules.sampleSchoolAddress.limit; i += 1) valueOf(await start(world));

    expect(await start(world)).toEqual({ ok: false, error: { code: 'rate_limited' } });
    expect((await start(world, '198.51.100.7')).ok).toBe(true);
  });

  it('counts an unknown address only toward the day’s total', async () => {
    const world = makeWorld();
    for (let i = 0; i < rateRules.sampleSchoolAddress.limit; i += 1) {
      valueOf(await start(world, null));
    }

    expect((await start(world, null)).ok).toBe(true);
  });

  it('remembers the visitor’s browser on the session', async () => {
    const world = makeWorld();
    const started = valueOf(await start(world));

    const session = await world.sessions.findByTokenHash(
      await world.tokenHasher.hash(started.token),
    );
    expect(session?.device).toEqual({ browser: 'chrome', os: 'windows' });
  });

  it('allows 40 a day across the site, and a refused address does not use one up', async () => {
    const world = makeWorld();
    await start(world, 'busy');
    await start(world, 'busy');
    await start(world, 'busy');
    await start(world, 'busy');
    for (let i = 3; i < rateRules.sampleSchool.limit; i += 1) {
      valueOf(await start(world, `visitor-${String(i)}`));
    }

    expect(await start(world, 'one-more')).toEqual({
      ok: false,
      error: { code: 'sample_schools_full' },
    });
  });

  it('is a school of its own: another school’s classes are out of reach', async () => {
    const world = makeWorld();
    const { user: other } = await signedUp(world);
    const otherClass = valueOf(
      await new CreateClass(world).execute({
        actor: other,
        details: { name: '5B' },
      }),
    );

    const started = valueOf(await start(world));

    expect(started.school.id).not.toBe(other.schoolId);
    expect(
      await new GetClass(world).execute({ actor: started.user, classId: otherClass.id }),
    ).toEqual({ ok: false, error: { code: 'not_found' } });
    expect(
      (await new ListClasses(world).execute({ actor: started.user })).map((c) => c.id),
    ).not.toContain(otherClass.id);
  });
});

describe('GetSampleSchool', () => {
  it('tells the app a sample school’s end and tries, and nothing for a real school', async () => {
    const world = makeWorld();
    const { user, sample } = valueOf(await start(world));
    const { user: real } = await signedUp(world);

    expect(await new GetSampleSchool(world).execute({ actor: user })).toEqual(sample);
    expect(await new GetSampleSchool(world).execute({ actor: real })).toBeNull();
  });
});

describe('AI tries in a sample school', () => {
  it('allows five and then explains they are used up', async () => {
    const world = makeWorld();
    const { user } = valueOf(await start(world));

    for (let i = 0; i < sampleAiTries; i += 1) {
      expect((await checkAiAccess(world, user)).ok).toBe(true);
    }

    expect(await checkAiAccess(world, user)).toEqual({
      ok: false,
      error: { code: 'sample_ai_used_up' },
    });
    expect((await world.sampleSchools.find(user.schoolId))?.aiTriesUsed).toBe(sampleAiTries);
  });

  it('charges a prep week three tries, and refuses one that would go past five', async () => {
    const world = makeWorld();
    const { user } = valueOf(await start(world));

    expect((await checkAiAccess(world, user, prepWeekAiTries)).ok).toBe(true);
    expect(await checkAiAccess(world, user, prepWeekAiTries)).toEqual({
      ok: false,
      error: { code: 'sample_ai_used_up' },
    });
    expect((await checkAiAccess(world, user)).ok).toBe(true);
    expect((await checkAiAccess(world, user)).ok).toBe(true);
    expect((await checkAiAccess(world, user)).ok).toBe(false);
  });

  it('counts nothing for a real school', async () => {
    const world = makeWorld();
    const { user } = await signedUp(world);

    for (let i = 0; i <= sampleAiTries; i += 1) {
      expect((await checkAiAccess(world, user)).ok).toBe(true);
    }
  });

  it('spends no try when AI is refused for another reason', async () => {
    const world = makeWorld();
    const { user, school } = valueOf(await start(world));
    await world.schools.save({ ...school, features: { ...school.features, ai: false } });

    expect(await checkAiAccess(world, user)).toEqual({
      ok: false,
      error: { code: 'ai_off_for_school' },
    });
    expect((await world.sampleSchools.find(user.schoolId))?.aiTriesUsed).toBe(0);
  });
});

describe('what a sample school cannot do', () => {
  it('takes no payment', async () => {
    const world = makeWorld();
    const actor = await teacherInSample(world);

    expect(
      await new StartCheckout(world).execute({
        actor,
        planId: 'individual_monthly',
        quantity: 1,
        locale: 'es',
      }),
    ).toEqual(sampleFailure);
    expect(world.checkout.requests).toEqual([]);
  });

  it('emails no family a portal link', async () => {
    const world = makeWorld();
    const { user: actor, cls, student } = await withSampleClass(world);

    expect(
      await new EmailPortalLink(world).execute({
        actor,
        classId: cls,
        studentId: student,
        to: 'parent@example.com',
      }),
    ).toEqual(sampleFailure);
    expect(world.mailer.outbox).toEqual([]);
  });

  it('emails no password link', async () => {
    const world = makeWorld();
    const actor = await teacherInSample(world);

    expect(
      await new SendPasswordLink({
        ...world,
        passwordTokens: new InMemoryPasswordTokenRepository(),
      }).execute({ actor, userId: actor.id }),
    ).toEqual(sampleFailure);
    expect(world.mailer.outbox).toEqual([]);
  });

  it('publishes a prep week but emails no family', async () => {
    const world = makeWorld();
    const { ref } = await readyBatch(world);
    await world.sampleSchools.save(
      startSampleSchool({ schoolId: ref.actor.schoolId, now: world.clock.now() }),
    );

    const published = valueOf(await new PublishPrepBatch(world).execute(ref));

    expect(published.published).toMatchObject({ emailsSent: 0, emailsFailed: 0 });
    expect(world.mailer.outbox).toEqual([]);
  });

  it('connects no Canva, Microsoft or Google Classroom account', async () => {
    const world = makeWorld();
    const actor = await teacherInSample(world);
    const canvaConnections = new InMemoryCanvaConnectionRepository();
    const microsoftConnections = new InMemoryMicrosoftConnectionRepository();
    const deps = {
      ...world,
      cipher: new FakeSecretCipher(),
      canvaAuth: new FakeCanvaAuthorization(),
      canvaConnections,
      microsoftAuth: new FakeMicrosoftAuthorization(),
      microsoftConnections,
      classroomAuth: new FakeClassroomAuthorization(),
    };
    const redirectUri = 'https://app.test/callback';

    expect(
      await new FinishCanvaConnect(deps).execute({
        actor,
        code: FakeCanvaAuthorization.code,
        codeVerifier: FakeCanvaAuthorization.verifier,
        redirectUri,
      }),
    ).toEqual(sampleFailure);
    expect(
      await new FinishMicrosoftConnect(deps).execute({
        actor,
        code: FakeMicrosoftAuthorization.code,
        codeVerifier: FakeMicrosoftAuthorization.verifier,
        redirectUri,
      }),
    ).toEqual(sampleFailure);
    expect(
      await new FinishClassroomConnect(deps).execute({
        actor,
        code: 'classroom-code',
        redirectUri,
      }),
    ).toEqual(sampleFailure);
    expect(await canvaConnections.find(actor.schoolId, actor.id)).toBeNull();
    expect(await microsoftConnections.find(actor.schoolId, actor.id)).toBeNull();
    expect(await world.classroomConnections.find(actor.schoolId, actor.id)).toBeNull();
  });
});

/** A sample school's teacher, its class and the class's students. */
async function withSampleClass(world: World) {
  const { user } = valueOf(await start(world));
  const [cls] = await new ListClasses(world).execute({ actor: user });
  if (cls === undefined) throw new Error('no sample class');
  const students = await world.students.listByClass(user.schoolId, cls.id);
  const [first] = students;
  if (first === undefined) throw new Error('no sample students');
  return { user, cls: cls.id, student: first.id };
}

describe('SkipUndeliverableMail', () => {
  it('drops mail to a .invalid address and passes everything else on', async () => {
    const world = makeWorld();
    const mailer = new SkipUndeliverableMail(world.mailer);
    const message = { subject: 'Hi', text: 'Hello', html: '<p>Hello</p>' };

    expect((await mailer.send({ ...message, to: 'teacher-x@sample.invalid' as never })).ok).toBe(
      true,
    );
    valueOf(await mailer.send({ ...message, to: 'ana@school.edu' as never }));

    expect(world.mailer.outbox.map((m) => m.to)).toEqual(['ana@school.edu']);
  });
});

describe('EraseEndedSampleSchools', () => {
  it('erases each sample school once it ends, without a deletion proof, and no real school', async () => {
    const world = makeWorld();
    const { user: real } = await signedUp(world);
    const first = valueOf(await start(world));
    world.clock.advanceBy(60 * 60 * 1000);
    valueOf(await start(world, 'second'));
    const erase = new EraseEndedSampleSchools(world);

    world.clock.advanceBy(23 * 60 * 60 * 1000 - 1);
    expect(await erase.execute()).toBe(0);
    world.clock.advanceBy(1);
    expect(await erase.execute()).toBe(1);

    expect(world.schoolEraser.erasedSamples).toEqual([first.school.id]);
    expect(world.schoolEraser.erased).toEqual([]);
    expect(world.schoolEraser.erasedSamples).not.toContain(real.schoolId);
  });
});
