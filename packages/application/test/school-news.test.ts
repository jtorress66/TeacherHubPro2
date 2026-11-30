import { describe, expect, it } from 'vitest';
import {
  startSampleSchool,
  type AnnouncementId,
  type ClassId,
  type LocalDate,
  type SchoolEventId,
  type User,
} from '@thp/domain';
import {
  AddSchoolEvent,
  AddStudent,
  AnnouncementEmailHandler,
  CreateClass,
  DeleteAnnouncement,
  DeleteSchoolEvent,
  IssuePortalLink,
  ListAnnouncements,
  ListSchoolEvents,
  OpenFamilyPortal,
  PostAnnouncement,
  ReadFamilyCalendar,
  announcementEmailJobKind,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, signedUp, type World } from './world.ts';

const forbidden = { ok: false, error: { code: 'forbidden' } };
const notFound = { ok: false, error: { code: 'not_found' } };
const today = '2026-09-01' as LocalDate;
const tokenOf = (url: string): string => url.split('/p/')[1] ?? '';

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
      details: { firstName: 'Dani', lastName: 'Ortiz' },
    }),
  );
  return { world, owner: owner.actor, teacher, science: owner.cls, art, ana: owner.ana, dani };
}

const post = (
  world: World,
  actor: User,
  classId: ClassId | null,
  fields: Partial<{ title: string; body: string; emailFamilies: boolean }> = {},
) =>
  new PostAnnouncement(world).execute({
    actor,
    classId,
    title: 'Picture day',
    body: 'Wear your best smile.',
    emailFamilies: false,
    ...fields,
  });

const addEvent = (
  world: World,
  actor: User,
  fields: Partial<{ kind: string; title: string; startDate: string; endDate: string }> = {},
) =>
  new AddSchoolEvent(world).execute({
    actor,
    details: {
      kind: 'no_school',
      title: 'Labor Day',
      startDate: '2026-09-07',
      endDate: '',
      notes: '',
      ...fields,
    },
  });

/** Runs every queued announcement email, as the worker would; returns what each job reported. */
async function sendEmails(world: World): Promise<unknown[]> {
  const results: unknown[] = [];
  for (
    let job = await world.jobs.claimNext([announcementEmailJobKind]);
    job !== null;
    job = await world.jobs.claimNext([announcementEmailJobKind])
  ) {
    const done = await new AnnouncementEmailHandler(world).handle(job);
    if (done.ok) await world.jobs.complete(job.id, done.value);
    results.push(done);
  }
  return results;
}

async function familyPortal(world: World, actor: User, classId: ClassId, studentId: string) {
  const { url } = valueOf(
    await new IssuePortalLink(world).execute({
      actor,
      classId,
      studentId: studentId as never,
    }),
  );
  const token = tokenOf(url);
  return {
    token,
    open: async () =>
      valueOf(await new OpenFamilyPortal(world).execute({ token, timeZone: 'UTC' })),
  };
}

describe('posting announcements', () => {
  it('lets whoever runs the school post to the whole school', async () => {
    const s = await school();
    const made = valueOf(await post(s.world, s.owner, null, { title: '  Picture day ' }));
    expect(made).toMatchObject({
      schoolId: s.owner.schoolId,
      classId: null,
      authorId: s.owner.id,
      title: 'Picture day',
      postedAt: s.world.clock.now(),
    });
  });

  it('lets a teacher post to their own class, but not the whole school or another class', async () => {
    const s = await school();
    expect((await post(s.world, s.teacher, s.art.id)).ok).toBe(true);
    expect(await post(s.world, s.teacher, null)).toEqual(forbidden);
    expect(await post(s.world, s.teacher, s.science.id)).toEqual(forbidden);
  });

  it('cannot reach another school’s class', async () => {
    const s = await school();
    const other = await signedUp(s.world, 'other@school.edu');
    expect(await post(s.world, other.user, s.science.id)).toEqual(notFound);
  });

  it('refuses a post without a title', async () => {
    const s = await school();
    expect(await post(s.world, s.owner, null, { title: ' ' })).toEqual({
      ok: false,
      error: { field: 'title', code: 'required' },
    });
  });
});

describe('listing and deleting announcements', () => {
  it('shows a teacher the school’s posts and their classes’, with who posted and where', async () => {
    const s = await school();
    valueOf(await post(s.world, s.owner, null, { title: 'School news' }));
    valueOf(await post(s.world, s.owner, s.science.id, { title: 'Science news' }));
    valueOf(await post(s.world, s.teacher, s.art.id, { title: 'Art news' }));

    const forTeacher = await new ListAnnouncements(s.world).execute({ actor: s.teacher });
    expect(forTeacher.canPostToSchool).toBe(false);
    expect(forTeacher.classes.map((cls) => cls.name)).toEqual(['Arte 3']);
    expect(
      forTeacher.announcements.map((row) => [
        row.announcement.title,
        row.className,
        row.authorName,
        row.canRemove,
      ]),
    ).toEqual([
      ['School news', null, 'Ana López', false],
      ['Art news', 'Arte 3', 'Rosa Vega', true],
    ]);

    const forOwner = await new ListAnnouncements(s.world).execute({ actor: s.owner });
    expect(forOwner.canPostToSchool).toBe(true);
    expect(forOwner.classes.map((cls) => cls.name).sort()).toEqual(['Arte 3', 'Ciencias 5']);
    expect(forOwner.announcements).toHaveLength(3);
    expect(forOwner.announcements.every((row) => row.canRemove)).toBe(true);
  });

  it('lets the author or whoever runs the school delete a post, and no one else', async () => {
    const s = await school();
    const schoolPost = valueOf(await post(s.world, s.owner, null));
    const artPost = valueOf(await post(s.world, s.teacher, s.art.id));
    const del = (actor: User, id: AnnouncementId) =>
      new DeleteAnnouncement(s.world).execute({ actor, announcementId: id });

    expect(await del(s.teacher, schoolPost.id)).toEqual(forbidden);
    expect((await del(s.owner, artPost.id)).ok).toBe(true);
    expect(await s.world.announcements.find(s.owner.schoolId, artPost.id)).toBeNull();
    const other = await signedUp(s.world, 'other@school.edu');
    expect(await del(other.user, schoolPost.id)).toEqual(notFound);
  });
});

describe('announcement emails', () => {
  it('emails each family once, in their language, only when asked', async () => {
    const s = await school();
    await s.world.students.save({
      ...s.ana,
      parentEmail: 'family@example.com' as never,
      familyLanguage: 'en',
    });
    const ben = (await s.world.students.listByClass(s.owner.schoolId, s.science.id)).find(
      (student) => student.firstName === 'Ben',
    );
    if (ben === undefined) throw new Error('no Ben');
    // Siblings share the address: one email.
    await s.world.students.save({ ...ben, parentEmail: 'family@example.com' as never });
    await s.world.students.save({ ...s.dani, parentEmail: 'dani@example.com' as never });

    valueOf(await post(s.world, s.owner, null, { title: 'Quiet' }));
    valueOf(await post(s.world, s.owner, null, { title: 'No school Monday', emailFamilies: true }));
    expect(await sendEmails(s.world)).toEqual([{ ok: true, value: { sent: 2, failed: 0 } }]);

    expect(s.world.mailer.outbox.map((mail) => [mail.to, mail.subject]).sort()).toEqual([
      ['dani@example.com', '[es] No school Monday'],
      ['family@example.com', '[en] No school Monday'],
    ]);
  });

  it('emails only the class’s families for a class post', async () => {
    const s = await school();
    await s.world.students.save({ ...s.ana, parentEmail: 'ana@example.com' as never });
    await s.world.students.save({ ...s.dani, parentEmail: 'dani@example.com' as never });
    valueOf(await post(s.world, s.teacher, s.art.id, { emailFamilies: true }));
    await sendEmails(s.world);
    expect(s.world.mailer.outbox.map((mail) => mail.to)).toEqual(['dani@example.com']);
  });

  it('sends nothing from a sample school, or for a post deleted before it went out', async () => {
    const s = await school();
    await s.world.students.save({ ...s.ana, parentEmail: 'ana@example.com' as never });
    const removed = valueOf(await post(s.world, s.owner, null, { emailFamilies: true }));
    valueOf(
      await new DeleteAnnouncement(s.world).execute({
        actor: s.owner,
        announcementId: removed.id,
      }),
    );
    await sendEmails(s.world);

    await s.world.sampleSchools.save(
      startSampleSchool({ schoolId: s.owner.schoolId, now: s.world.clock.now() }),
    );
    valueOf(await post(s.world, s.owner, null, { emailFamilies: true }));
    await sendEmails(s.world);
    expect(s.world.mailer.outbox).toEqual([]);
  });
});

describe('the school calendar', () => {
  it('lets whoever runs the school add and delete events; teachers only see them', async () => {
    const s = await school();
    const event = valueOf(await addEvent(s.world, s.owner));
    expect(event).toMatchObject({ kind: 'no_school', title: 'Labor Day', endDate: '2026-09-07' });
    expect(await addEvent(s.world, s.teacher)).toEqual(forbidden);
    expect(
      await new DeleteSchoolEvent(s.world).execute({ actor: s.teacher, eventId: event.id }),
    ).toEqual(forbidden);

    const seen = await new ListSchoolEvents(s.world).execute({ actor: s.teacher, today });
    expect(seen).toEqual({ canManage: false, events: [event] });

    valueOf(await new DeleteSchoolEvent(s.world).execute({ actor: s.owner, eventId: event.id }));
    expect((await new ListSchoolEvents(s.world).execute({ actor: s.owner, today })).events).toEqual(
      [],
    );
  });

  it('lists events still to come, earliest first', async () => {
    const s = await school();
    valueOf(await addEvent(s.world, s.owner, { title: 'Past', startDate: '2026-08-20' }));
    const later = valueOf(
      await addEvent(s.world, s.owner, { kind: 'event', title: 'Fair', startDate: '2026-10-02' }),
    );
    const now = valueOf(
      await addEvent(s.world, s.owner, {
        title: 'Break',
        startDate: '2026-08-31',
        endDate: '2026-09-02',
      }),
    );
    const listed = await new ListSchoolEvents(s.world).execute({ actor: s.owner, today });
    expect(listed).toEqual({ canManage: true, events: [now, later] });
  });

  it('keeps each school’s calendar to itself', async () => {
    const s = await school();
    const event = valueOf(await addEvent(s.world, s.owner));
    const other = await signedUp(s.world, 'other@school.edu');
    expect(
      (await new ListSchoolEvents(s.world).execute({ actor: other.user, today })).events,
    ).toEqual([]);
    expect(
      await new DeleteSchoolEvent(s.world).execute({ actor: other.user, eventId: event.id }),
    ).toEqual(notFound);
    expect(
      await new DeleteSchoolEvent(s.world).execute({
        actor: s.owner,
        eventId: 'missing' as SchoolEventId,
      }),
    ).toEqual(notFound);
  });
});

describe('the family portal', () => {
  it('shows the school’s and the child’s class’s posts, and the coming school days', async () => {
    const s = await school();
    valueOf(await post(s.world, s.owner, null, { title: 'School news' }));
    s.world.clock.advanceBy(60_000);
    valueOf(await post(s.world, s.teacher, s.art.id, { title: 'Art news' }));
    valueOf(await post(s.world, s.owner, s.science.id, { title: 'Science news' }));
    const labor = valueOf(await addEvent(s.world, s.owner));
    valueOf(await addEvent(s.world, s.owner, { title: 'Too far', startDate: '2027-01-15' }));

    const portal = await (await familyPortal(s.world, s.teacher, s.art.id, s.dani.id)).open();
    expect(portal.announcements.map((a) => a.title)).toEqual(['Art news', 'School news']);
    expect(portal.events).toEqual([labor]);
  });

  it('no longer shows a deleted post', async () => {
    const s = await school();
    const made = valueOf(await post(s.world, s.owner, null));
    const family = await familyPortal(s.world, s.owner, s.science.id, s.ana.id);
    expect((await family.open()).announcements).toHaveLength(1);
    valueOf(
      await new DeleteAnnouncement(s.world).execute({ actor: s.owner, announcementId: made.id }),
    );
    expect((await family.open()).announcements).toEqual([]);
  });

  it('gives the family the school calendar to add to their phone', async () => {
    const s = await school();
    valueOf(await addEvent(s.world, s.owner));
    const family = await familyPortal(s.world, s.owner, s.science.id, s.ana.id);
    const labels = {
      calendarName: (schoolName: string) => `${schoolName} calendar`,
      noSchool: (title: string) => `No school: ${title}`,
    };

    const calendar = valueOf(
      await new ReadFamilyCalendar(s.world).execute({ token: family.token, labels }),
    );
    expect(calendar.text).toContain('X-WR-CALNAME:Mi escuela calendar');
    expect(calendar.text).toContain('SUMMARY:No school: Labor Day');
    expect(calendar.text).toContain('DTSTART;VALUE=DATE:20260907');
    expect(await new ReadFamilyCalendar(s.world).execute({ token: 'wrong', labels })).toEqual(
      notFound,
    );
  });
});
