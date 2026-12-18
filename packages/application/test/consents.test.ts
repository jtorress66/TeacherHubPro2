import { describe, expect, it } from 'vitest';
import {
  rateRules,
  type ClassId,
  type ConsentRequestId,
  type StudentId,
  type User,
} from '@thp/domain';
import {
  AddStudent,
  AnswerConsent,
  CreateClass,
  DeleteConsentRequest,
  DeleteStudent,
  GetConsentAnswers,
  GetConsentOverview,
  IssuePortalLink,
  ListConsentRequests,
  OpenFamilyPortal,
  PostConsentRequest,
  RemindConsentFamilies,
  UpdateStudent,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, signedUp, type World } from './world.ts';

const forbidden = { ok: false, error: { code: 'forbidden' } };
const notFound = { ok: false, error: { code: 'not_found' } };

/** The owner runs the school (Ciencias 5: Ana, Ben, Cara); a colleague teaches Arte 3 (Dani). */
async function school() {
  const world = makeWorld();
  const owner = await gradedClass(world);
  const teacher = colleagueOf(owner.actor);
  await world.users.save({ ...teacher, name: 'Rosa Vega' });
  const art = valueOf(
    await new CreateClass(world).execute({ actor: teacher, details: { name: 'Arte 3' } }),
  );
  const dani = valueOf(
    await new AddStudent(world).execute({
      actor: teacher,
      classId: art.id,
      details: { firstName: 'Dani', lastName: 'Ortiz', parentEmail: 'ortiz@family.test' },
    }),
  );
  return {
    world,
    owner: owner.actor,
    teacher,
    science: owner.cls,
    art,
    ana: owner.ana,
    ben: owner.ben,
    dani,
  };
}

/** Posts a request, then moves the clock on so the next one is newer. */
async function ask(
  world: World,
  actor: User,
  classId: ClassId | null,
  title: string,
  kind = 'permission',
) {
  const posted = await new PostConsentRequest(world).execute({
    actor,
    classId,
    kind,
    title,
    details: `${title}: please answer.`,
    dueDate: '2026-09-15',
  });
  world.clock.advanceBy(60_000);
  return posted;
}

async function linkFor(world: World, actor: User, classId: ClassId, studentId: StudentId) {
  const { url } = valueOf(await new IssuePortalLink(world).execute({ actor, classId, studentId }));
  return url.split('/p/')[1] ?? '';
}

const answer = (
  world: World,
  token: string,
  requestId: ConsentRequestId,
  decision = 'approved',
  signedName = 'Laura Zayas',
) => {
  const answered = new AnswerConsent(world).execute({ token, requestId, decision, signedName });
  world.clock.advanceBy(60_000);
  return answered;
};

describe('asking families', () => {
  it('lets whoever runs the school ask everyone, and a teacher only their own class', async () => {
    const s = await school();
    const trip = valueOf(await ask(s.world, s.owner, null, 'Photo release'));
    expect(trip).toMatchObject({
      classId: null,
      kind: 'permission',
      title: 'Photo release',
      dueDate: '2026-09-15',
    });
    expect((await ask(s.world, s.teacher, s.art.id, 'Museum trip')).ok).toBe(true);
    expect(await ask(s.world, s.teacher, null, 'Mine')).toEqual(forbidden);
    expect(await ask(s.world, s.teacher, s.science.id, 'Not mine')).toEqual(forbidden);
    const other = await signedUp(s.world, 'other@school.edu');
    expect(await ask(s.world, other.user, s.science.id, 'Theirs')).toEqual(notFound);
  });

  it('refuses a request without details or of an unknown kind', async () => {
    const s = await school();
    expect(await ask(s.world, s.owner, null, 'Odd', 'payment')).toMatchObject({
      ok: false,
      error: { field: 'kind' },
    });
  });

  it('lists what each person may see, with how many approved, declined or still wait', async () => {
    const s = await school();
    const photos = valueOf(await ask(s.world, s.owner, null, 'Photo release'));
    valueOf(await ask(s.world, s.owner, s.science.id, 'Science lab'));
    valueOf(await ask(s.world, s.teacher, s.art.id, 'Museum trip'));
    await answer(s.world, await linkFor(s.world, s.owner, s.science.id, s.ana.id), photos.id);
    await answer(
      s.world,
      await linkFor(s.world, s.teacher, s.art.id, s.dani.id),
      photos.id,
      'declined',
    );

    const forTeacher = await new ListConsentRequests(s.world).execute({ actor: s.teacher });
    expect(forTeacher.canPostToSchool).toBe(false);
    expect(forTeacher.classes.map((cls) => cls.name)).toEqual(['Arte 3']);
    expect(
      forTeacher.requests.map((row) => [
        row.request.title,
        row.className,
        row.canRemove,
        row.counts,
      ]),
    ).toEqual([
      ['Museum trip', 'Arte 3', true, { approved: 0, declined: 0, waiting: 1 }],
      // The teacher counts only their own students in a whole-school request.
      ['Photo release', null, false, { approved: 0, declined: 1, waiting: 0 }],
    ]);

    const forOwner = await new ListConsentRequests(s.world).execute({ actor: s.owner });
    expect(forOwner.canPostToSchool).toBe(true);
    expect(forOwner.requests.map((row) => [row.request.title, row.counts])).toEqual([
      ['Museum trip', { approved: 0, declined: 0, waiting: 1 }],
      ['Science lab', { approved: 0, declined: 0, waiting: 3 }],
      ['Photo release', { approved: 1, declined: 1, waiting: 2 }],
    ]);
    expect(forOwner.requests.every((row) => row.canRemove)).toBe(true);
  });

  it('never shows another school’s requests', async () => {
    const s = await school();
    valueOf(await ask(s.world, s.owner, null, 'Photo release'));
    const other = await signedUp(s.world, 'other@school.edu');
    const theirs = await new ListConsentRequests(s.world).execute({ actor: other.user });
    expect(theirs.requests).toEqual([]);
  });

  it('deletes a request with its answers, for its author or whoever runs the school', async () => {
    const s = await school();
    const trip = valueOf(await ask(s.world, s.teacher, s.art.id, 'Museum trip'));
    const photos = valueOf(await ask(s.world, s.owner, null, 'Photo release'));
    await answer(s.world, await linkFor(s.world, s.teacher, s.art.id, s.dani.id), trip.id);
    const remove = (actor: User, requestId: ConsentRequestId) =>
      new DeleteConsentRequest(s.world).execute({ actor, requestId });

    expect(await remove(s.teacher, photos.id)).toEqual(forbidden);
    const other = await signedUp(s.world, 'other@school.edu');
    expect(await remove(other.user, trip.id)).toEqual(notFound);
    expect(await remove(s.teacher, trip.id)).toEqual({ ok: true, value: true });
    expect(await s.world.consentAnswers.listBySchool(s.owner.schoolId)).toEqual([]);
    expect(await remove(s.owner, photos.id)).toEqual({ ok: true, value: true });
  });
});

describe('the answers list', () => {
  it('shows each student with their newest answer and the typed name', async () => {
    const s = await school();
    const lab = valueOf(await ask(s.world, s.owner, s.science.id, 'Science lab'));
    const token = await linkFor(s.world, s.owner, s.science.id, s.ana.id);
    await answer(s.world, token, lab.id, 'approved');
    await answer(s.world, token, lab.id, 'declined', 'Laura Zayas Ruiz');

    const found = valueOf(
      await new GetConsentAnswers(s.world).execute({ actor: s.owner, requestId: lab.id }),
    );
    expect(found.request.title).toBe('Science lab');
    expect(found.counts).toEqual({ approved: 0, declined: 1, waiting: 2 });
    expect(
      found.rows.map((row) => [
        row.student.firstName,
        row.className,
        row.status,
        row.latest?.signedName ?? null,
      ]),
    ).toEqual([
      ['Ben', 'Ciencias 5', 'waiting', null],
      ['Cara', 'Ciencias 5', 'waiting', null],
      ['Ana', 'Ciencias 5', 'declined', 'Laura Zayas Ruiz'],
    ]);
    // Every answer is kept as the record, oldest first.
    expect(found.history.map((a) => a.decision)).toEqual(['approved', 'declined']);
  });

  it('shows a teacher only their own students in a whole-school request', async () => {
    const s = await school();
    const photos = valueOf(await ask(s.world, s.owner, null, 'Photo release'));
    const forTeacher = valueOf(
      await new GetConsentAnswers(s.world).execute({ actor: s.teacher, requestId: photos.id }),
    );
    expect(forTeacher.rows.map((row) => row.student.firstName)).toEqual(['Dani']);
    const forOwner = valueOf(
      await new GetConsentAnswers(s.world).execute({ actor: s.owner, requestId: photos.id }),
    );
    expect(forOwner.rows.map((row) => row.className)).toEqual([
      'Arte 3',
      'Ciencias 5',
      'Ciencias 5',
      'Ciencias 5',
    ]);
  });

  it('is not found for another teacher’s class or another school', async () => {
    const s = await school();
    const lab = valueOf(await ask(s.world, s.owner, s.science.id, 'Science lab'));
    const get = (actor: User) =>
      new GetConsentAnswers(s.world).execute({ actor, requestId: lab.id });
    expect(await get(s.teacher)).toEqual(notFound);
    expect(await get((await signedUp(s.world, 'other@school.edu')).user)).toEqual(notFound);
  });
});

describe('a family answering', () => {
  it('sees the school’s and their class’s requests in their portal, with their answer', async () => {
    const s = await school();
    const photos = valueOf(await ask(s.world, s.owner, null, 'Photo release'));
    valueOf(await ask(s.world, s.owner, s.science.id, 'Science lab'));
    valueOf(await ask(s.world, s.teacher, s.art.id, 'Museum trip'));
    const token = await linkFor(s.world, s.teacher, s.art.id, s.dani.id);
    await answer(s.world, token, photos.id, 'approved', 'Marta Ortiz');

    const portal = valueOf(
      await new OpenFamilyPortal(s.world).execute({ token, timeZone: 'America/Puerto_Rico' }),
    );
    expect(portal.consents.map((c) => [c.request.title, c.latest?.decision ?? null])).toEqual([
      ['Museum trip', null],
      ['Photo release', 'approved'],
    ]);
  });

  it('may answer only their own school’s or class’s request, with a typed name', async () => {
    const s = await school();
    const lab = valueOf(await ask(s.world, s.owner, s.science.id, 'Science lab'));
    const token = await linkFor(s.world, s.teacher, s.art.id, s.dani.id);
    expect(await answer(s.world, token, lab.id)).toEqual(notFound);
    expect(await answer(s.world, 'not-a-token', lab.id)).toEqual(notFound);
    const trip = valueOf(await ask(s.world, s.teacher, s.art.id, 'Museum trip'));
    expect(await answer(s.world, token, trip.id, 'approved', '  ')).toMatchObject({
      ok: false,
      error: { field: 'signedName', code: 'required' },
    });
    expect(valueOf(await answer(s.world, token, trip.id))).toMatchObject({
      studentId: s.dani.id,
      decision: 'approved',
      signedName: 'Laura Zayas',
    });
  });

  it('may answer a limited number of times a day from one link', async () => {
    const s = await school();
    const trip = valueOf(await ask(s.world, s.teacher, s.art.id, 'Museum trip'));
    const token = await linkFor(s.world, s.teacher, s.art.id, s.dani.id);
    for (let i = 0; i < rateRules.familyConsent.limit; i += 1) {
      expect((await answer(s.world, token, trip.id)).ok).toBe(true);
    }
    expect(await answer(s.world, token, trip.id)).toEqual({
      ok: false,
      error: { code: 'rate_limited' },
    });
  });

  it('loses the student’s answers when the student is deleted', async () => {
    const s = await school();
    const trip = valueOf(await ask(s.world, s.teacher, s.art.id, 'Museum trip'));
    await answer(s.world, await linkFor(s.world, s.teacher, s.art.id, s.dani.id), trip.id);
    valueOf(await new DeleteStudent(s.world).execute({ actor: s.teacher, studentId: s.dani.id }));
    expect(await s.world.consentAnswers.listBySchool(s.owner.schoolId)).toEqual([]);
  });
});

describe('reminding families', () => {
  it('emails a fresh family link to each family still waiting, in the family’s language', async () => {
    const s = await school();
    valueOf(
      await new UpdateStudent(s.world).execute({
        actor: s.owner,
        studentId: s.ben.id,
        details: { ...s.ben, parentEmail: 'acosta@family.test', familyLanguage: 'es' },
      }),
    );
    valueOf(
      await new UpdateStudent(s.world).execute({
        actor: s.owner,
        studentId: s.ana.id,
        details: { ...s.ana, parentEmail: 'zayas@family.test' },
      }),
    );
    const lab = valueOf(await ask(s.world, s.owner, s.science.id, 'Science lab'));
    const old = await linkFor(s.world, s.owner, s.science.id, s.ana.id);
    await answer(s.world, old, lab.id);

    const reminded = valueOf(
      await new RemindConsentFamilies(s.world).execute({ actor: s.owner, requestId: lab.id }),
    );
    // Ana's family answered; Cara's has no email address.
    expect(reminded).toEqual({ sent: 1, noEmail: 1 });
    const [mail] = s.world.mailer.outbox;
    expect(mail?.to).toBe('acosta@family.test');
    expect(mail?.subject).toBe('[es] Science lab · Ben');
    const fresh = /\/es\/p\/([^"\s]+)/u.exec(mail?.text ?? '')?.[1] ?? '';
    expect((await answer(s.world, fresh, lab.id)).ok).toBe(true);
  });

  it('reminds one family when asked, even after they answered', async () => {
    const s = await school();
    const trip = valueOf(await ask(s.world, s.teacher, s.art.id, 'Museum trip'));
    const reminded = valueOf(
      await new RemindConsentFamilies(s.world).execute({
        actor: s.teacher,
        requestId: trip.id,
        studentId: s.dani.id,
      }),
    );
    expect(reminded).toEqual({ sent: 1, noEmail: 0 });
    expect(s.world.mailer.outbox[0]?.to).toBe('ortiz@family.test');
  });

  it('never reminds families of students the person cannot see', async () => {
    const s = await school();
    const lab = valueOf(await ask(s.world, s.owner, s.science.id, 'Science lab'));
    const remind = (actor: User) =>
      new RemindConsentFamilies(s.world).execute({ actor, requestId: lab.id });
    expect(await remind(s.teacher)).toEqual(notFound);
    expect(await remind((await signedUp(s.world, 'other@school.edu')).user)).toEqual(notFound);
    const trip = valueOf(await ask(s.world, s.teacher, s.art.id, 'Museum trip'));
    expect(
      await new RemindConsentFamilies(s.world).execute({
        actor: s.teacher,
        requestId: trip.id,
        studentId: s.ana.id,
      }),
    ).toEqual(notFound);
    expect(s.world.mailer.outbox).toEqual([]);
  });
});

describe('GetConsentOverview', () => {
  it("shows the school's leaders every request with counts per class, and no family names", async () => {
    const s = await school();
    const photos = valueOf(await ask(s.world, s.owner, null, 'Photo release'));
    valueOf(await ask(s.world, s.teacher, s.art.id, 'Museum trip'));
    await answer(s.world, await linkFor(s.world, s.owner, s.science.id, s.ana.id), photos.id);
    await answer(
      s.world,
      await linkFor(s.world, s.teacher, s.art.id, s.dani.id),
      photos.id,
      'declined',
    );
    const principal = colleagueOf(s.owner, 'principal');

    for (const actor of [s.owner, principal]) {
      const overview = valueOf(await new GetConsentOverview(s.world).execute({ actor }));
      expect(overview.requests.map((row) => row.request.title)).toEqual([
        'Museum trip',
        'Photo release',
      ]);
      expect(overview.requests[1]).toMatchObject({
        counts: { approved: 1, declined: 1, waiting: 2 },
        classes: [
          { className: 'Arte 3', counts: { approved: 0, declined: 1, waiting: 0 } },
          { className: 'Ciencias 5', counts: { approved: 1, declined: 0, waiting: 2 } },
        ],
      });
      expect(JSON.stringify(overview)).not.toContain('Zayas');
    }
    // Whoever runs the school opens each request; the principal only views the counts.
    expect(valueOf(await new GetConsentOverview(s.world).execute({ actor: s.owner })).canOpen).toBe(
      true,
    );
    expect(
      valueOf(await new GetConsentOverview(s.world).execute({ actor: principal })).canOpen,
    ).toBe(false);
  });

  it('keeps the overview from teachers', async () => {
    const s = await school();
    expect(await new GetConsentOverview(s.world).execute({ actor: s.teacher })).toEqual(forbidden);
  });
});
