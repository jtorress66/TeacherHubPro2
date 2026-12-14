import { describe, expect, it } from 'vitest';
import type { Game, GameHomeworkId } from '@thp/domain';
import { sampleGameContent } from '@thp/testing';
import {
  AssignGameHomework,
  CloseGameHomework,
  CreateGame,
  DeleteGame,
  DeleteGameHomework,
  FinishGameRound,
  GetHomeworkProgress,
  IssueLinks,
  IssuePortalLink,
  ListGameHomework,
  OpenFamilyPortal,
  OpenStudentLink,
  ReopenGameHomework,
  StartGameRound,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { advanceDays, makeWorld, type World } from './world.ts';

const dayMs = 24 * 60 * 60 * 1000;
const notFound = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

async function setUp(world: World) {
  const setup = await gradedClass(world);
  const game = valueOf(
    await new CreateGame(world).execute({
      actor: setup.actor,
      title: 'Planets',
      mode: 'quiz',
      content: sampleGameContent.questions,
      classId: setup.cls.id,
    }),
  );
  const issued = valueOf(
    await new IssueLinks(world).execute({ actor: setup.actor, classId: setup.cls.id }),
  );
  const tokenOf = (name: string) =>
    issued.find((row) => row.student.firstName === name)?.token ?? '';
  const inDays = (days: number) => new Date(world.clock.now().getTime() + days * dayMs);
  const assign = (days = 4, actor = setup.actor) =>
    new AssignGameHomework(world).execute({ actor, gameId: game.id, dueAt: inDays(days) });
  return { ...setup, game, anaToken: tokenOf('Ana'), benToken: tokenOf('Ben'), assign };
}

/** Plays a full round from a link with the first `right` answers right. */
async function play(world: World, token: string, game: Game, right: number) {
  const round = valueOf(await new StartGameRound(world).execute({ token, gameId: game.id }));
  const perfect = world.gameModes.get(round.mode)?.solve(game.content, round.seed) as number[];
  return valueOf(
    await new FinishGameRound(world).execute({
      token,
      gameId: game.id,
      mode: round.mode,
      seed: round.seed,
      answers: perfect.map((answer, i) => (i < right ? answer : -1)),
      durationMs: 1000,
    }),
  );
}

describe('Game homework: setting it', () => {
  it('a teacher sets a class game as homework, due at a date and time', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const homework = valueOf(await s.assign(4));
    expect(homework).toMatchObject({ gameId: s.game.id, classId: s.cls.id, closedAt: null });
    expect(
      valueOf(await new ListGameHomework(world).execute({ actor: s.actor, gameId: s.game.id })),
    ).toEqual([
      expect.objectContaining({
        homework,
        state: 'open',
        done: 0,
        late: 0,
        notStarted: expect.any(Number) as number,
      }),
    ]);
  });

  it('refuses a due date in the past, a game without a class, and another teacher', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    expect(await s.assign(-1)).toEqual({
      ok: false,
      error: { field: 'dueAt', code: 'out_of_range' },
    });
    const noClass = valueOf(
      await new CreateGame(world).execute({
        actor: s.actor,
        title: 'Loose game',
        mode: 'quiz',
        content: sampleGameContent.questions,
        classId: null,
      }),
    );
    expect(
      await new AssignGameHomework(world).execute({
        actor: s.actor,
        gameId: noClass.id,
        dueAt: new Date(world.clock.now().getTime() + dayMs),
      }),
    ).toEqual({ ok: false, error: { field: 'classId', code: 'required' } });
    expect(await s.assign(4, colleagueOf(s.actor))).toEqual(forbidden);
  });

  it('closes, reopens and deletes homework; other teachers cannot', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const homework = valueOf(await s.assign());
    const ref = { actor: s.actor, homeworkId: homework.id };
    expect(valueOf(await new CloseGameHomework(world).execute(ref)).closedAt).not.toBeNull();
    expect(valueOf(await new ReopenGameHomework(world).execute(ref)).closedAt).toBeNull();
    expect(
      await new CloseGameHomework(world).execute({ ...ref, actor: colleagueOf(s.actor) }),
    ).toEqual(forbidden);
    valueOf(await new DeleteGameHomework(world).execute(ref));
    expect(await new CloseGameHomework(world).execute(ref)).toEqual(notFound);
    expect(
      await new CloseGameHomework(world).execute({
        actor: s.actor,
        homeworkId: 'missing' as GameHomeworkId,
      }),
    ).toEqual(notFound);
  });

  it('deleting the game deletes its homework', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    valueOf(await s.assign());
    valueOf(await new DeleteGame(world).execute({ actor: s.actor, gameId: s.game.id }));
    expect(await world.gameHomework.listByClass(s.actor.schoolId, s.cls.id)).toEqual([]);
  });
});

describe('Game homework: progress', () => {
  it('shows who is done, late or not started, and the most missed questions without names', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const homework = valueOf(await s.assign(2));
    await play(world, s.anaToken, s.game, 2);
    await play(world, s.anaToken, s.game, 4);
    advanceDays(world, 3);
    await play(world, s.benToken, s.game, 3);

    const progress = valueOf(
      await new GetHomeworkProgress(world).execute({ actor: s.actor, homeworkId: homework.id }),
    );
    expect(progress.state).toBe('late');
    expect(progress.students.find((row) => row.name.startsWith('Ana'))).toMatchObject({
      status: 'done',
      attempts: 2,
      bestPercent: 100,
    });
    expect(progress.students.find((row) => row.name.startsWith('Ben'))).toMatchObject({
      status: 'late',
      attempts: 1,
    });
    expect(progress.students.filter((row) => row.status === 'not_started').length).toBeGreaterThan(
      0,
    );
    // Ana's first try missed 2 items and Ben's 1: each missed item names its question.
    expect(progress.mostMissed.reduce((sum, row) => sum + row.students, 0)).toBe(3);
    expect(progress.mostMissed[0]?.label).toEqual(expect.any(String));
    expect(JSON.stringify(progress.mostMissed)).not.toMatch(/Ana|Ben/u);
    expect(
      await new GetHomeworkProgress(world).execute({
        actor: colleagueOf(s.actor),
        homeworkId: homework.id,
      }),
    ).toEqual(forbidden);
  });

  it('practice is never saved, so it never counts toward homework', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const homework = valueOf(await s.assign());
    const round = valueOf(
      await new StartGameRound(world).execute({
        token: s.anaToken,
        gameId: s.game.id,
        practice: [0],
      }),
    );
    valueOf(
      await new FinishGameRound(world).execute({
        token: s.anaToken,
        gameId: s.game.id,
        mode: round.mode,
        seed: round.seed,
        answers: [],
        durationMs: 1,
        practice: [0],
      }),
    );
    const progress = valueOf(
      await new GetHomeworkProgress(world).execute({ actor: s.actor, homeworkId: homework.id }),
    );
    expect(progress.students.every((row) => row.status === 'not_started')).toBe(true);
  });
});

describe('Game homework: students and families', () => {
  it('the student’s link lists open homework with its due date and whether it is done', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const homework = valueOf(await s.assign(2));
    const portal = async () =>
      valueOf(await new OpenStudentLink(world).execute({ token: s.anaToken })).homework;
    expect(await portal()).toEqual([
      {
        id: homework.id,
        gameId: s.game.id,
        title: 'Planets',
        dueAt: homework.dueAt,
        state: 'open',
        status: 'not_started',
      },
    ]);
    await play(world, s.anaToken, s.game, 1);
    expect((await portal())[0]?.status).toBe('done');
    advanceDays(world, 3);
    expect((await portal())[0]?.state).toBe('late');
    valueOf(
      await new CloseGameHomework(world).execute({ actor: s.actor, homeworkId: homework.id }),
    );
    expect(await portal()).toEqual([]);
  });

  it('the family portal lists the child’s homework with its due date and status', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const homework = valueOf(await s.assign(2));
    const { url } = valueOf(
      await new IssuePortalLink(world).execute({
        actor: s.actor,
        classId: s.cls.id,
        studentId: s.ana.id,
      }),
    );
    const token = url.split('/p/')[1] ?? '';
    await play(world, s.anaToken, s.game, 1);
    const portal = valueOf(await new OpenFamilyPortal(world).execute({ token, timeZone: 'UTC' }));
    expect(portal.homework).toEqual([
      {
        id: homework.id,
        gameId: s.game.id,
        title: 'Planets',
        dueAt: homework.dueAt,
        state: 'open',
        status: 'done',
      },
    ]);
  });
});
