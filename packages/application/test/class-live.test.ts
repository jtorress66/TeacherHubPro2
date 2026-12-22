import { describe, expect, it } from 'vitest';
import type { PresentationId, StudentId } from '@thp/domain';
import { aPresentation, lessonSlides, sampleGameContent } from '@thp/testing';
import {
  CreateGame,
  EndLiveSession,
  FindClassLive,
  GetLiveView,
  IssueLinks,
  JoinClassLive,
  JoinLiveSession,
  OpenLiveHost,
  StartLessonSession,
  StartLiveSession,
  VerifyLessonTicket,
  VerifyLiveTicket,
} from '../src/index.ts';
import { gradedClass, valueOf } from './classroom.ts';
import { makeWorld, type World } from './world.ts';

const notFound = { ok: false, error: { code: 'not_found' } };
const threeHours = 3 * 60 * 60 * 1000;

/** A class whose students have links, with a game and a presentation ready to show live. */
async function setUp(world: World) {
  const setup = await gradedClass(world);
  const { actor, cls } = setup;
  const issued = valueOf(await new IssueLinks(world).execute({ actor, classId: cls.id }));
  const tokenOf = (id: StudentId) => issued.find((row) => row.student.id === id)?.token ?? '';
  const game = valueOf(
    await new CreateGame(world).execute({
      actor,
      title: 'Planets',
      mode: 'quiz',
      content: sampleGameContent.questions,
      classId: cls.id,
    }),
  );
  const deck = aPresentation({
    id: 'deck-1' as PresentationId,
    schoolId: actor.schoolId,
    teacherId: actor.id,
    name: 'Volcanoes',
    slides: lessonSlides,
  });
  await world.presentations.save(deck);
  const startGame = async () =>
    valueOf(
      await new StartLiveSession(world).execute({
        actor,
        gameId: game.id,
        classId: cls.id,
        kind: 'live',
      }),
    );
  const startLesson = async () =>
    valueOf(
      await new StartLessonSession(world).execute({
        actor,
        presentationId: deck.id,
        classId: cls.id,
      }),
    );
  const token = tokenOf(setup.ana.id);
  const find = async () => valueOf(await new FindClassLive(world).execute({ token }));
  const join = () => new JoinClassLive(world).execute({ token });
  return { ...setup, token, startGame, startLesson, find, join };
}

describe('what a student’s class is doing live', () => {
  it('is nothing until the teacher starts, then the game, and nothing again once it ends', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    expect(await s.find()).toBeNull();
    const session = await s.startGame();
    expect(await s.find()).toEqual({ kind: 'game', title: 'Planets' });
    const host = valueOf(
      await new OpenLiveHost(world).execute({ actor: s.actor, sessionId: session.id }),
    );
    const actor = valueOf(await new VerifyLiveTicket(world).execute({ ticket: host.ticket }));
    valueOf(await new EndLiveSession(world).execute({ actor }));
    expect(await s.find()).toBeNull();
  });

  it('is whichever the teacher started last, a game or a lesson', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    await s.startGame();
    world.clock.advanceBy(1000);
    await s.startLesson();
    expect(await s.find()).toEqual({ kind: 'lesson', title: 'Volcanoes' });
  });

  it('is not one left open for hours, nor another class’s', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const session = await s.startGame();
    await world.liveSessions.save({ ...session, classId: 'class-other' as never });
    expect(await s.find()).toBeNull();
    expect(await s.join()).toEqual(notFound);
    await world.liveSessions.save(session);
    world.clock.advanceBy(threeHours);
    expect(await s.find()).toBeNull();
    expect(await s.join()).toEqual(notFound);
  });

  it('is not found with a link that does not work', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    await s.startGame();
    expect(await new FindClassLive(world).execute({ token: 'nope' })).toEqual(notFound);
    expect(await new JoinClassLive(world).execute({ token: 'nope' })).toEqual(notFound);
  });
});

describe('joining from the student’s own link', () => {
  it('joins the game as that student, with no PIN and no name to pick', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    await s.startGame();
    const joined = valueOf(await s.join());
    expect(joined.kind).toBe('game');
    const actor = valueOf(await new VerifyLiveTicket(world).execute({ ticket: joined.ticket }));
    const view = valueOf(await new GetLiveView(world).execute({ actor }));
    expect(view.you?.firstName).toBe('Ana');
    expect(view.players).toHaveLength(1);
  });

  it('takes back their own seat, even one taken on another device', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const session = await s.startGame();
    valueOf(await new JoinLiveSession(world).execute({ pin: session.pin, studentId: s.ana.id }));
    const joined = valueOf(await s.join());
    const actor = valueOf(await new VerifyLiveTicket(world).execute({ ticket: joined.ticket }));
    expect(valueOf(await new GetLiveView(world).execute({ actor })).players).toHaveLength(1);
  });

  it('joins a lesson the same way, once', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const lesson = await s.startLesson();
    const joined = valueOf(await s.join());
    expect(joined.kind).toBe('lesson');
    valueOf(await s.join());
    expect((await new VerifyLessonTicket(world).execute({ ticket: joined.ticket })).ok).toBe(true);
    const people = await world.lessonParticipants.listBySession(lesson.schoolId, lesson.id);
    expect(people.map((p) => p.studentId)).toEqual([s.ana.id]);
  });
});
