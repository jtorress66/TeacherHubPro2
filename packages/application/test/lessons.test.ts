import { describe, expect, it } from 'vitest';
import {
  blankSlide,
  pinFromSeed,
  type LessonSessionId,
  type PresentationId,
  type UserId,
} from '@thp/domain';
import {
  aLessonSession,
  aLiveSession,
  aPresentation,
  aUser,
  InMemoryLessonSessionRepository,
  InMemoryLiveSessionRepository,
  lessonSlides,
} from '@thp/testing';
import { freePin } from '../src/live/free-pin.ts';
import {
  DeleteLessonSession,
  EndLesson,
  FindLessonByPin,
  GetLessonResults,
  GetLessonView,
  GoToLessonSlide,
  HideLessonResponse,
  JoinLessonSession,
  ListLessonSessions,
  OpenLessonHost,
  RemoveLessonParticipant,
  SetLessonLock,
  SetLessonNames,
  SetLessonResults,
  StartLesson,
  StartLessonSession,
  SubmitLessonResponse,
  VerifyLessonTicket,
  VerifyLiveTicket,
  type LessonActor,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, type World } from './world.ts';

const notFound = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };
const notAllowed = { ok: false, error: { field: 'status', code: 'not_allowed' } };

async function setUp(world: World) {
  const setup = await gradedClass(world);
  const presentation = aPresentation({
    id: 'deck-1' as PresentationId,
    schoolId: setup.actor.schoolId,
    teacherId: setup.actor.id,
    name: 'Volcanoes',
    slides: lessonSlides,
  });
  await world.presentations.save(presentation);
  const session = valueOf(
    await new StartLessonSession(world).execute({
      actor: setup.actor,
      presentationId: presentation.id,
      classId: setup.cls.id,
    }),
  );
  const hostTicket = valueOf(
    await new OpenLessonHost(world).execute({ actor: setup.actor, sessionId: session.id }),
  ).ticket;
  const host = valueOf(await new VerifyLessonTicket(world).execute({ ticket: hostTicket }));
  const join = async (studentId: string) => {
    const joined = valueOf(
      await new JoinLessonSession(world).execute({ pin: session.pin, studentId }),
    );
    return {
      ...joined,
      actor: valueOf(await new VerifyLessonTicket(world).execute({ ticket: joined.ticket })),
    };
  };
  const view = async (actor: LessonActor) =>
    valueOf(await new GetLessonView(world).execute({ actor }));
  return { ...setup, presentation, session, host, hostTicket, join, view };
}

/** A lesson started and on the slide with a quick check (slide 2). */
async function onQuickCheck(world: World) {
  const s = await setUp(world);
  valueOf(await new StartLesson(world).execute({ actor: s.host }));
  valueOf(await new GoToLessonSlide(world).execute({ actor: s.host, slide: 2 }));
  return s;
}

describe('starting a live lesson', () => {
  it('copies the teacher’s slides for their class, in the lobby with a fresh PIN', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    expect(s.session).toMatchObject({
      presentationId: s.presentation.id,
      classId: s.cls.id,
      title: 'Volcanoes',
      slides: lessonSlides,
      status: 'lobby',
    });
    expect(s.session.pin).toMatch(/^\d{6}$/u);
    expect(
      valueOf(
        await new ListLessonSessions(world).execute({
          actor: s.actor,
          presentationId: s.presentation.id,
        }),
      ),
    ).toEqual([s.session]);
  });

  it('never gives a lesson the PIN of an open game, or of another open lesson', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const again = valueOf(
      await new StartLessonSession(world).execute({
        actor: s.actor,
        presentationId: s.presentation.id,
        classId: s.cls.id,
      }),
    );
    expect(again.pin).not.toBe(s.session.pin);
  });

  it('only from the teacher’s own presentation, for a class they manage', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const colleague = colleagueOf(s.actor);
    expect(
      await new StartLessonSession(world).execute({
        actor: colleague,
        presentationId: s.presentation.id,
        classId: s.cls.id,
      }),
    ).toEqual(notFound);
    expect(
      await new ListLessonSessions(world).execute({
        actor: colleague,
        presentationId: s.presentation.id,
      }),
    ).toEqual(notFound);
  });

  it('another teacher or school cannot open, read or delete the lesson', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const outsider = aUser({
      id: 'outsider' as UserId,
      schoolId: 'school-x' as never,
      role: 'school_admin',
    });
    const ref = { sessionId: s.session.id };
    for (const UseCase of [OpenLessonHost, GetLessonResults, DeleteLessonSession]) {
      expect(await new UseCase(world).execute({ ...ref, actor: outsider })).toEqual(notFound);
      expect(await new UseCase(world).execute({ ...ref, actor: colleagueOf(s.actor) })).toEqual(
        forbidden,
      );
    }
  });
});

describe('joining a live lesson', () => {
  it('finds the lesson by PIN and lists the class’s first names', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const lobby = valueOf(await new FindLessonByPin(world).execute({ pin: s.session.pin }));
    expect(lobby.title).toBe('Volcanoes');
    expect(lobby.names.map((n) => n.name)).toEqual(['Ana', 'Ben', 'Cara']);
    expect(await new FindLessonByPin(world).execute({ pin: '000000' })).toEqual(notFound);
  });

  it('a taken name opens only on the device that holds its token', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const ana = await s.join(s.ana.id);
    expect(
      await new JoinLessonSession(world).execute({ pin: s.session.pin, studentId: s.ana.id }),
    ).toEqual({ ok: false, error: { code: 'name_taken' } });
    const back = valueOf(
      await new JoinLessonSession(world).execute({
        pin: s.session.pin,
        studentId: s.ana.id,
        reconnectToken: ana.reconnectToken,
      }),
    );
    expect(back.participantId).toBe(ana.participantId);
    const lobby = valueOf(await new FindLessonByPin(world).execute({ pin: s.session.pin }));
    expect(lobby.names.find((n) => n.studentId === s.ana.id)?.taken).toBe(true);
  });

  it('a removed student’s ticket stops working', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const ana = await s.join(s.ana.id);
    valueOf(
      await new RemoveLessonParticipant(world).execute({
        actor: s.host,
        participantId: ana.participantId,
      }),
    );
    expect(await new VerifyLessonTicket(world).execute({ ticket: ana.ticket })).toEqual({
      ok: false,
      error: { code: 'unauthenticated' },
    });
  });

  it('a lesson ticket never opens a game, and a student cannot run the lesson', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const ana = await s.join(s.ana.id);
    expect(await new VerifyLiveTicket(world).execute({ ticket: s.hostTicket })).toEqual({
      ok: false,
      error: { code: 'unauthenticated' },
    });
    expect(await new StartLesson(world).execute({ actor: ana.actor })).toEqual(forbidden);
    expect(
      await new RemoveLessonParticipant(world).execute({
        actor: ana.actor,
        participantId: ana.participantId,
      }),
    ).toEqual(forbidden);
  });

  it('a lesson left open for three hours closes when someone tries to join', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    world.clock.advanceBy(3 * 60 * 60 * 1000);
    expect(await new FindLessonByPin(world).execute({ pin: s.session.pin })).toEqual(notFound);
    expect((await world.lessonSessions.findById(s.actor.schoolId, s.session.id))?.status).toBe(
      'ended',
    );
  });
});

describe('running a live lesson', () => {
  it('the teacher moves through slides, locks answers and shows results', async () => {
    const world = makeWorld();
    const s = await onQuickCheck(world);
    expect((await s.view(s.host)).current).toBe(2);
    valueOf(await new SetLessonLock(world).execute({ actor: s.host, locked: true }));
    valueOf(await new SetLessonResults(world).execute({ actor: s.host, shown: true }));
    expect(await s.view(s.host)).toMatchObject({ locked: true, showResults: true });
    expect(await new GoToLessonSlide(world).execute({ actor: s.host, slide: 9 })).toEqual({
      ok: false,
      error: { field: 'slide', code: 'out_of_range' },
    });
    valueOf(await new EndLesson(world).execute({ actor: s.host }));
    expect(await new GoToLessonSlide(world).execute({ actor: s.host, slide: 1 })).toEqual(
      notAllowed,
    );
  });

  it('a student answers the slide on screen while answers are open, and may change it', async () => {
    const world = makeWorld();
    const s = await onQuickCheck(world);
    const ana = await s.join(s.ana.id);
    const answer = (slide: number, choice: number) =>
      new SubmitLessonResponse(world).execute({ actor: ana.actor, slide, answer: { choice } });
    expect(await answer(1, 0)).toEqual(notAllowed);
    expect(await answer(2, 5)).toEqual({
      ok: false,
      error: { field: 'choice', code: 'out_of_range' },
    });
    valueOf(await answer(2, 0));
    valueOf(await answer(2, 1));
    expect((await s.view(ana.actor)).yourAnswer).toEqual({ kind: 'choice', choice: 1 });
    expect((await s.view(s.host)).answered).toBe(1);
    valueOf(await new SetLessonLock(world).execute({ actor: s.host, locked: true }));
    expect(await answer(2, 0)).toEqual(notAllowed);
  });

  it('a plain slide takes no answers', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    valueOf(await new StartLesson(world).execute({ actor: s.host }));
    const ana = await s.join(s.ana.id);
    expect(
      await new SubmitLessonResponse(world).execute({
        actor: ana.actor,
        slide: 0,
        answer: { choice: 0 },
      }),
    ).toEqual({ ok: false, error: { field: 'slide', code: 'not_allowed' } });
  });

  it('students see neither the right answer nor the results until the teacher shows them', async () => {
    const world = makeWorld();
    const s = await onQuickCheck(world);
    const ana = await s.join(s.ana.id);
    const before = await s.view(ana.actor);
    expect(before.slide.activity).toEqual({
      kind: 'poll',
      prompt: 'Lava is…',
      options: ['Cold rock', 'Melted rock'],
    });
    expect(before).toMatchObject({ results: null, pin: null, people: null, role: 'student' });
    valueOf(await new SetLessonResults(world).execute({ actor: s.host, shown: true }));
    const after = await s.view(ana.actor);
    expect(after.slide.activity).toMatchObject({ kind: 'quick_check', answer: 1 });
    expect(after.results).toMatchObject({ kind: 'choices', answer: 1 });
  });

  it('the big screen shows the PIN and how many joined, and names only when turned on', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    await s.join(s.ana.id);
    expect(await s.view(s.host)).toMatchObject({
      pin: s.session.pin,
      joined: 1,
      people: null,
      showNames: false,
    });
    valueOf(await new SetLessonNames(world).execute({ actor: s.host, shown: true }));
    expect((await s.view(s.host)).people?.map((p) => p.name)).toEqual(['Ana']);
  });

  it('a hidden answer leaves the screens but stays on the teacher’s results, and stays hidden when changed', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const deck = { ...s.presentation, id: 'deck-2' as PresentationId };
    await world.presentations.save({
      ...deck,
      slides: [
        blankSlide('title', 'Volcanoes'),
        {
          ...blankSlide('content', 'Think'),
          activity: { kind: 'open_answer', prompt: 'Why do volcanoes erupt?' },
        },
      ],
    });
    const lesson = valueOf(
      await new StartLessonSession(world).execute({
        actor: s.actor,
        presentationId: deck.id,
        classId: s.cls.id,
      }),
    );
    const host = valueOf(
      await new VerifyLessonTicket(world).execute({
        ticket: valueOf(
          await new OpenLessonHost(world).execute({ actor: s.actor, sessionId: lesson.id }),
        ).ticket,
      }),
    );
    valueOf(await new StartLesson(world).execute({ actor: host }));
    valueOf(await new GoToLessonSlide(world).execute({ actor: host, slide: 1 }));
    const joined = valueOf(
      await new JoinLessonSession(world).execute({ pin: lesson.pin, studentId: s.ben.id }),
    );
    const ben = valueOf(await new VerifyLessonTicket(world).execute({ ticket: joined.ticket }));
    const say = (text: string) =>
      new SubmitLessonResponse(world).execute({ actor: ben, slide: 1, answer: { text } });
    valueOf(await say('Something unkind'));
    valueOf(
      await new HideLessonResponse(world).execute({
        actor: host,
        participantId: joined.participantId,
        slide: 1,
        hidden: true,
      }),
    );
    valueOf(await say('Something else unkind'));
    expect((await s.view(host)).results).toEqual({ kind: 'texts', total: 1, answers: [] });
    const results = valueOf(
      await new GetLessonResults(world).execute({ actor: s.actor, sessionId: lesson.id }),
    );
    expect(results.slides[0]?.answers).toEqual([
      {
        participantId: joined.participantId,
        name: 'Ben',
        answer: { kind: 'text', text: 'Something else unkind' },
        hidden: true,
      },
    ]);
    expect(
      await new HideLessonResponse(world).execute({
        actor: ben,
        participantId: joined.participantId,
        slide: 1,
        hidden: false,
      }),
    ).toEqual(forbidden);
  });
});

describe('after a live lesson', () => {
  it('the teacher’s results list each activity slide with every answer and name', async () => {
    const world = makeWorld();
    const s = await onQuickCheck(world);
    const ana = await s.join(s.ana.id);
    valueOf(
      await new SubmitLessonResponse(world).execute({
        actor: ana.actor,
        slide: 2,
        answer: { choice: 1 },
      }),
    );
    const results = valueOf(
      await new GetLessonResults(world).execute({ actor: s.actor, sessionId: s.session.id }),
    );
    expect(results.participants.map((p) => p.name)).toEqual(['Ana']);
    expect(results.slides.map((slide) => slide.index)).toEqual([1, 2]);
    expect(results.slides[1]).toMatchObject({
      results: { kind: 'choices', counts: [0, 1], answer: 1, total: 1 },
      answers: [{ name: 'Ana', answer: { kind: 'choice', choice: 1 }, hidden: false }],
    });
  });

  it('deleting the lesson removes who joined and every answer', async () => {
    const world = makeWorld();
    const s = await onQuickCheck(world);
    const ana = await s.join(s.ana.id);
    valueOf(
      await new SubmitLessonResponse(world).execute({
        actor: ana.actor,
        slide: 2,
        answer: { choice: 1 },
      }),
    );
    valueOf(
      await new DeleteLessonSession(world).execute({ actor: s.actor, sessionId: s.session.id }),
    );
    const { schoolId } = s.actor;
    expect(await world.lessonSessions.findById(schoolId, s.session.id)).toBeNull();
    expect(await world.lessonParticipants.listBySession(schoolId, s.session.id)).toEqual([]);
    expect(await world.lessonResponses.listBySession(schoolId, s.session.id)).toEqual([]);
    expect(
      await new GetLessonResults(world).execute({
        actor: s.actor,
        sessionId: 'missing' as LessonSessionId,
      }),
    ).toEqual(notFound);
  });
});

describe('a free PIN', () => {
  it('skips a PIN an open game or lesson is using, and gives up after many tries', async () => {
    const liveSessions = new InMemoryLiveSessionRepository();
    const lessonSessions = new InMemoryLessonSessionRepository();
    await liveSessions.save(aLiveSession({ pin: pinFromSeed(1) }));
    await lessonSessions.save(aLessonSession({ pin: pinFromSeed(2) }));
    const seeds = (values: number[]) => ({ next: () => values.shift() ?? 1 });
    expect(await freePin({ seeds: seeds([1, 2, 3]), liveSessions, lessonSessions })).toBe(
      pinFromSeed(3),
    );
    expect(await freePin({ seeds: seeds([]), liveSessions, lessonSessions })).toBeNull();
  });
});
