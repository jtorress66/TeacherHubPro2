import { describe, expect, it } from 'vitest';
import type { Language, SchoolDocumentId, User } from '@thp/domain';
import { InMemoryCalendarFeedRepository, aUser, sampleGameContent } from '@thp/testing';
import {
  AnswerConsent,
  CreateGame,
  FindLiveSessionByPin,
  IssueLinks,
  IssuePortalLink,
  JoinLiveSession,
  MakeCalendarLink,
  OpenApplicationForm,
  OpenFamilyPortal,
  OpenStudentLink,
  PostConsentRequest,
  ReadCalendarFeed,
  ReadFamilyCalendar,
  ReadFamilyDocument,
  ReadFamilyLunchPdf,
  ReadFamilyMessages,
  ReadFamilySchoolLogo,
  SaveAdmissionSettings,
  SendFamilyMessage,
  StartLiveSession,
  UploadReturnedForm,
  type CalendarFeedLabels,
} from '../src/index.ts';
import { gradedClass, valueOf } from './classroom.ts';
import { makeWorld, paidFor } from './world.ts';

const planEnded = { ok: false, error: { code: 'plan_ended' } };
const notFound = { ok: false, error: { code: 'not_found' } };
const dayMs = 24 * 60 * 60 * 1000;

const hourMs = 60 * 60 * 1000;

/** A teacher on a trial, with a class, a student link, a family portal link and a live game. */
async function school() {
  const world = { ...makeWorld(), calendarFeeds: new InMemoryCalendarFeedRepository() };
  const setup = await gradedClass(world);
  const { actor, cls, ana } = setup;
  const studentToken =
    valueOf(await new IssueLinks(world).execute({ actor, classId: cls.id })).find(
      (row) => row.student.id === ana.id,
    )?.token ?? '';
  const { url } = valueOf(
    await new IssuePortalLink(world).execute({ actor, classId: cls.id, studentId: ana.id }),
  );
  const familyToken = url.split('/p/')[1] ?? '';
  const game = valueOf(
    await new CreateGame(world).execute({
      actor,
      title: 'Planets',
      mode: 'quiz',
      content: sampleGameContent.questions,
      classId: cls.id,
    }),
  );
  const calendar = valueOf(await new MakeCalendarLink(world).execute({ actor }));
  const calendarToken = /\/api\/calendar\/([^/]+)\.ics$/u.exec(calendar.url)?.[1] ?? '';
  const admissions = valueOf(
    await new SaveAdmissionSettings(world).execute({
      actor,
      enabled: true,
      grades: ['K'],
      schoolYears: ['2027-2028'],
      welcome: 'Welcome',
      welcomeEs: 'Bienvenidos',
    }),
  );
  return {
    world,
    setup,
    studentToken,
    familyToken,
    gameId: game.id,
    pin: '',
    calendarToken,
    code: admissions.code,
  };
}

const feedLabels = (language: Language): CalendarFeedLabels => ({
  calendarName: `TeacherHubPro (${language})`,
  untitledPlan: 'Lesson plan',
  due: (title, className) => `Due: ${title} (${className})`,
  noSchool: (title) => `No school: ${title}`,
});

const familyLabels = {
  calendarName: (schoolName: string) => `${schoolName} calendar`,
  noSchool: (title: string) => `No school: ${title}`,
};

type School = Awaited<ReturnType<typeof school>>;

/** The teacher starts a live game, whose PIN students then enter. */
async function startLive(s: School) {
  const { actor, cls } = s.setup;
  const live = valueOf(
    await new StartLiveSession(s.world).execute({
      actor,
      gameId: s.gameId,
      classId: cls.id,
      kind: 'live',
    }),
  );
  s.pin = live.pin;
}

/** The 7-day trial ends an hour after a live game starts, so the game itself is still fresh. */
async function endTrial(s: School) {
  s.world.clock.advanceBy(7 * dayMs - hourMs);
  await startLive(s);
  s.world.clock.advanceBy(2 * hourMs);
}

/** Every way a student or a family gets in, each returning the use case's result. */
const doors = (s: School) => {
  const { world } = s;
  const token = s.familyToken;
  return {
    studentLink: () => new OpenStudentLink(world).execute({ token: s.studentToken }),
    liveLobby: () => new FindLiveSessionByPin(world).execute({ pin: s.pin }),
    liveJoin: () => new JoinLiveSession(world).execute({ pin: s.pin, studentId: s.setup.ana.id }),
    familyPortal: () => new OpenFamilyPortal(world).execute({ token, timeZone: 'UTC' }),
    familyMessages: () => new ReadFamilyMessages(world).execute({ token }),
    familyWrites: () => new SendFamilyMessage(world).execute({ token, body: 'Hello' }),
    familyLunchPdf: () => new ReadFamilyLunchPdf(world).execute({ token }),
    familyCalendar: () => new ReadFamilyCalendar(world).execute({ token, labels: familyLabels }),
    familyLogo: () => new ReadFamilySchoolLogo(world).execute({ token }),
    familyDocument: () =>
      new ReadFamilyDocument(world).execute({ token, documentId: 'none' as SchoolDocumentId }),
    familyReturnsForm: () =>
      new UploadReturnedForm(world).execute({
        token,
        documentId: 'none' as SchoolDocumentId,
        fileName: 'signed.jpg',
        bytes: new Uint8Array([1, 2, 3]),
      }),
    teacherCalendarFeed: () =>
      new ReadCalendarFeed(world).execute({ token: s.calendarToken, labelsFor: feedLabels }),
    applicationForm: () => new OpenApplicationForm(world).execute({ code: s.code }),
  };
};

async function closedDoors(s: School): Promise<string[]> {
  const closed: string[] = [];
  for (const [name, open] of Object.entries(doors(s))) {
    const result = await open();
    if (!result.ok && ['plan_ended', 'not_found'].includes(result.error.code)) closed.push(name);
  }
  return closed;
}

describe('a school whose trial or plan has ended', () => {
  it('closes student links and family portals with a message saying so', async () => {
    const s = await school();
    await startLive(s);
    const door = doors(s);
    expect((await door.studentLink()).ok).toBe(true);
    expect((await door.familyPortal()).ok).toBe(true);
    expect((await door.liveLobby()).ok).toBe(true);

    await endTrial(s);

    expect(await door.studentLink()).toEqual(planEnded);
    expect(await door.familyPortal()).toEqual(planEnded);
    expect(await door.liveLobby()).toEqual(planEnded);
  });

  it('closes every way in for students, families and calendars, and opens them all once it pays', async () => {
    const s = await school();
    await startLive(s);
    const lunchPdfAndDocuments = ['familyLunchPdf', 'familyDocument', 'familyReturnsForm'];
    // Before: only the doors with nothing behind them yet (no lunch PDF, no document) say not found.
    expect(await closedDoors(s)).toEqual(lunchPdfAndDocuments);

    await endTrial(s);
    expect(await closedDoors(s)).toEqual(Object.keys(doors(s)));

    await paidFor(s.world, s.setup.actor.schoolId);
    expect(await closedDoors(s)).toEqual(lunchPdfAndDocuments);
  });

  it('keeps a family from answering a consent request', async () => {
    const s = await school();
    const request = valueOf(
      await new PostConsentRequest(s.world).execute({
        actor: s.setup.actor,
        classId: null,
        kind: 'permission',
        title: 'Trip',
        details: 'Please answer.',
        dueDate: null,
      }),
    );
    await endTrial(s);
    expect(
      await new AnswerConsent(s.world).execute({
        token: s.familyToken,
        requestId: request.id,
        decision: 'approved',
        signedName: 'Laura Zayas',
      }),
    ).toEqual(planEnded);
  });

  it("keeps the platform owners' own school open, as the owners are", async () => {
    const s = await school();
    await s.world.users.save(
      aUser({ id: 'owner-1' as User['id'], schoolId: s.setup.actor.schoolId, role: 'super_admin' }),
    );
    await endTrial(s);
    expect((await doors(s).studentLink()).ok).toBe(true);
  });

  it("does not close another school's links", async () => {
    const ended = await school();
    // The other school signs up 5 days later, so its trial runs on after the first one's ends.
    ended.world.clock.advanceBy(5 * dayMs);
    const other = await gradedClass(ended.world, 'other@x.edu');
    const token =
      valueOf(
        await new IssueLinks(ended.world).execute({ actor: other.actor, classId: other.cls.id }),
      )[0]?.token ?? '';
    ended.world.clock.advanceBy(3 * dayMs);
    expect(await doors(ended).studentLink()).toEqual(planEnded);
    expect((await new OpenStudentLink(ended.world).execute({ token })).ok).toBe(true);
  });

  it('says not found, not closed, for a link that does not exist', async () => {
    const s = await school();
    await endTrial(s);
    expect(await new OpenStudentLink(s.world).execute({ token: 'wrong' })).toEqual(notFound);
    expect(
      await new OpenFamilyPortal(s.world).execute({ token: 'wrong', timeZone: 'UTC' }),
    ).toEqual(notFound);
  });
});
