import { describe, expect, it } from 'vitest';
import {
  defaultGameModes,
  isCorrectLiveAnswer,
  liveExplanation,
  liveQuestions,
  type Game,
  type LiveSession,
  type LiveSessionId,
} from '@thp/domain';
import { aUser, sampleGameContent } from '@thp/testing';
import type { GameContent } from '@thp/domain';
import {
  CreateGame,
  DeleteLiveSession,
  EndLiveSession,
  FindLiveSessionByPin,
  FinishLivePractice,
  FinishSelfPacedRound,
  GetLiveInsights,
  GetLiveTypedAnswers,
  GetLiveView,
  JoinLiveSession,
  ListLiveSessions,
  NextLiveQuestion,
  OpenLiveHost,
  RemoveLivePlayer,
  RevealLiveAnswer,
  StartLiveGame,
  StartLivePractice,
  StartLiveSession,
  StartSelfPacedRound,
  SetStudentSupports,
  SubmitLiveAnswer,
  VerifyLiveTicket,
  type LiveActor,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, type World } from './world.ts';

const notFound = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

async function setUp(
  world: World,
  options: { readonly teamCount?: number; readonly content?: GameContent } = {},
) {
  const setup = await gradedClass(world);
  const { content = sampleGameContent.questions, ...sessionOptions } = options;
  const game = valueOf(
    await new CreateGame(world).execute({
      actor: setup.actor,
      title: 'Planets',
      mode: 'quiz',
      content,
      classId: setup.cls.id,
    }),
  );
  const session = valueOf(
    await new StartLiveSession(world).execute({
      actor: setup.actor,
      gameId: game.id,
      classId: setup.cls.id,
      kind: 'live',
      ...sessionOptions,
    }),
  );
  const host = valueOf(
    await new VerifyLiveTicket(world).execute({
      ticket: valueOf(
        await new OpenLiveHost(world).execute({ actor: setup.actor, sessionId: session.id }),
      ).ticket,
    }),
  );
  const join = async (studentId: string) => {
    const joined = valueOf(
      await new JoinLiveSession(world).execute({ pin: session.pin, studentId }),
    );
    return {
      ...joined,
      actor: valueOf(await new VerifyLiveTicket(world).execute({ ticket: joined.ticket })),
    };
  };
  return { ...setup, game, session, host, join };
}

/** The right choice for a question of the session. */
const rightChoice = (game: Game, session: LiveSession, question: number) =>
  (
    liveQuestions(game, session.mode, session.seed, defaultGameModes)?.[question]?.options ?? []
  ).findIndex((_, c) =>
    isCorrectLiveAnswer(game, session.mode, session.seed, question, c, defaultGameModes),
  );

const view = async (world: World, actor: LiveActor) =>
  valueOf(await new GetLiveView(world).execute({ actor }));

describe('Live sessions: starting and joining', () => {
  it('a teacher starts a live session of a game for a class, with a 6-digit PIN', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    expect(s.session).toMatchObject({
      kind: 'live',
      mode: 'quiz',
      status: 'lobby',
      questionCount: 4,
      questionSeconds: 20,
      classId: s.cls.id,
    });
    expect(s.session.pin).toMatch(/^\d{6}$/);
    expect(
      (await new ListLiveSessions(world).execute({ actor: s.actor })).map((x) => x.id),
    ).toEqual([s.session.id]);
  });

  it('refuses a mode that cannot run live, a class the teacher does not manage, and another teacher’s game', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const base = { actor: s.actor, gameId: s.game.id, classId: s.cls.id, kind: 'live' };
    expect(await new StartLiveSession(world).execute({ ...base, mode: 'memory' })).toEqual({
      ok: false,
      error: { field: 'mode', code: 'not_allowed' },
    });
    expect(await new StartLiveSession(world).execute({ ...base, kind: 'party' })).toEqual({
      ok: false,
      error: { field: 'kind', code: 'invalid_format' },
    });
    expect(
      await new StartLiveSession(world).execute({ ...base, actor: colleagueOf(s.actor) }),
    ).toEqual(forbidden);
    expect(
      await new StartLiveSession(world).execute({ ...base, classId: 'class-x' as never }),
    ).toEqual(notFound);
  });

  it('a student finds the session by PIN and sees only first names, greyed out once taken', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    await s.join(s.ana.id);
    const found = valueOf(
      await new FindLiveSessionByPin(world).execute({ pin: ` ${s.session.pin} ` }),
    );
    expect(found).toMatchObject({ sessionId: s.session.id, title: 'Planets' });
    expect(found.names).toEqual([
      { studentId: s.ana.id, name: 'Ana', taken: true },
      { studentId: s.ben.id, name: 'Ben', taken: false },
      { studentId: s.cara.id, name: 'Cara', taken: false },
    ]);
    expect(JSON.stringify(found)).not.toMatch(/Zayas|Acosta|Morales/);
    expect(await new FindLiveSessionByPin(world).execute({ pin: '000000' })).toEqual(notFound);
  });

  it('a taken name cannot be claimed again, except by the same device with its reconnect token', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const ana = await s.join(s.ana.id);
    expect(
      await new JoinLiveSession(world).execute({ pin: s.session.pin, studentId: s.ana.id }),
    ).toEqual({ ok: false, error: { code: 'name_taken' } });
    expect(
      await new JoinLiveSession(world).execute({
        pin: s.session.pin,
        studentId: s.ana.id,
        reconnectToken: 'wrong',
      }),
    ).toEqual({ ok: false, error: { code: 'name_taken' } });
    const again = valueOf(
      await new JoinLiveSession(world).execute({
        pin: s.session.pin,
        studentId: s.ana.id,
        reconnectToken: ana.reconnectToken,
      }),
    );
    expect(again.playerId).toBe(ana.playerId);
  });

  it('two devices tapping the same name at once: the second is told the name is taken', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const racing = {
      ...world,
      livePlayers: Object.assign(Object.create(world.livePlayers) as typeof world.livePlayers, {
        save: () => Promise.reject(new Error('duplicate key')),
      }),
    };
    expect(
      await new JoinLiveSession(racing).execute({ pin: s.session.pin, studentId: s.ben.id }),
    ).toEqual({ ok: false, error: { code: 'name_taken' } });
  });

  it('only the class’s students can join, and only an open session', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    expect(
      await new JoinLiveSession(world).execute({ pin: s.session.pin, studentId: 'student-x' }),
    ).toEqual(notFound);
    valueOf(await new EndLiveSession(world).execute({ actor: s.host }));
    expect(
      await new JoinLiveSession(world).execute({ pin: s.session.pin, studentId: s.ben.id }),
    ).toEqual(notFound);
  });

  it('a session left open for 3 hours closes itself and can no longer be found', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    world.clock.advanceBy(3 * 60 * 60 * 1000);
    expect(await new FindLiveSessionByPin(world).execute({ pin: s.session.pin })).toEqual(notFound);
    expect((await world.liveSessions.findById(s.actor.schoolId, s.session.id))?.status).toBe(
      'ended',
    );
  });

  it('tickets cannot be forged, and a removed player’s ticket stops working', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    expect(await new VerifyLiveTicket(world).execute({ ticket: 'forged.ticket.here' })).toEqual({
      ok: false,
      error: { code: 'unauthenticated' },
    });
    const ben = await s.join(s.ben.id);
    valueOf(await new RemoveLivePlayer(world).execute({ actor: s.host, playerId: ben.playerId }));
    expect(await new VerifyLiveTicket(world).execute({ ticket: ben.ticket })).toEqual({
      ok: false,
      error: { code: 'unauthenticated' },
    });
    world.clock.advanceBy(5 * 60 * 60 * 1000);
    const hostTicket = valueOf(
      await new OpenLiveHost(world).execute({ actor: s.actor, sessionId: s.session.id }),
    ).ticket;
    world.clock.advanceBy(5 * 60 * 60 * 1000);
    expect(await new VerifyLiveTicket(world).execute({ ticket: hostTicket })).toEqual({
      ok: false,
      error: { code: 'unauthenticated' },
    });
  });

  it('another teacher or school cannot open, delete or read the session', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const outsider = aUser({
      id: 'outsider' as never,
      schoolId: 'school-x' as never,
      role: 'school_admin',
    });
    const ref = { sessionId: s.session.id };
    expect(await new OpenLiveHost(world).execute({ ...ref, actor: colleagueOf(s.actor) })).toEqual(
      forbidden,
    );
    expect(await new OpenLiveHost(world).execute({ ...ref, actor: outsider })).toEqual(notFound);
    expect(await new DeleteLiveSession(world).execute({ ...ref, actor: outsider })).toEqual(
      notFound,
    );
    expect(
      await new GetLiveInsights(world).execute({ actor: outsider, gameId: s.game.id }),
    ).toEqual(notFound);
    expect(await new ListLiveSessions(world).execute({ actor: outsider })).toEqual([]);
  });
});

describe('Live sessions: playing', () => {
  it('the host runs the questions; answers are timed and scored on the server; the leaderboard ranks them', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const ana = await s.join(s.ana.id);
    const ben = await s.join(s.ben.id);
    const cara = await s.join(s.cara.id);
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));

    const lobbyView = await view(world, ana.actor);
    expect(lobbyView).toMatchObject({ status: 'question', current: 0, pin: null, reveal: null });
    expect(JSON.stringify(lobbyView.question)).not.toContain('answer');

    const explained: (string | null)[] = [];
    for (let q = 0; q < 4; q += 1) {
      const right = rightChoice(s.game, s.session, q);
      world.clock.advanceBy(2000);
      valueOf(
        await new SubmitLiveAnswer(world).execute({ actor: ana.actor, question: q, choice: right }),
      );
      world.clock.advanceBy(2000);
      valueOf(
        await new SubmitLiveAnswer(world).execute({
          actor: ben.actor,
          question: q,
          choice: q % 2 === 0 ? right : (right + 1) % 2,
        }),
      );
      const last = await new SubmitLiveAnswer(world).execute({
        actor: cara.actor,
        question: q,
        choice: right === 0 ? 1 : 0,
      });
      expect(valueOf(last).revealed).toBe(true);
      const revealed = await view(world, s.host);
      expect(revealed.status).toBe('reveal');
      expect(revealed.reveal).toMatchObject({
        correctChoice: right,
        stats: { answered: 3 },
        explanation: liveExplanation(s.game, s.session.mode, s.session.seed, q, defaultGameModes),
      });
      explained.push(revealed.reveal?.explanation ?? null);
      valueOf(await new NextLiveQuestion(world).execute({ actor: s.host }));
    }
    expect(explained).toContain('Jupiter is more massive than all the other planets together.');

    const end = await view(world, s.host);
    expect(end.status).toBe('ended');
    expect(end.leaderboard.map((row) => [row.firstName, row.correct])).toEqual([
      ['Ana', 4],
      ['Ben', 2],
      ['Cara', 0],
    ]);
    expect(end.leaderboard[0]?.score).toBeGreaterThan(end.leaderboard[1]?.score ?? 0);
    const anaView = await view(world, ana.actor);
    expect(anaView.you).toMatchObject({ firstName: 'Ana', rank: 1, correct: 4, streak: 4 });
  });

  it('one answer per question, only in time, and only from players', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const ana = await s.join(s.ana.id);
    await s.join(s.ben.id);
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));
    const submit = (choice: number, question = 0) =>
      new SubmitLiveAnswer(world).execute({ actor: ana.actor, question, choice });

    valueOf(await submit(0));
    expect(await submit(1)).toEqual({ ok: false, error: { field: 'answer', code: 'duplicate' } });
    expect(await submit(0, 1)).toEqual({
      ok: false,
      error: { field: 'answer', code: 'not_allowed' },
    });
    expect(
      await new SubmitLiveAnswer(world).execute({ actor: s.host, question: 0, choice: 0 }),
    ).toEqual(forbidden);
    expect(await new NextLiveQuestion(world).execute({ actor: ana.actor })).toEqual(forbidden);
    expect(await new StartLiveGame(world).execute({ actor: ana.actor })).toEqual(forbidden);
  });

  it('the timer reveals a question once its time is up, and a stale timer does nothing', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const ana = await s.join(s.ana.id);
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));
    world.clock.advanceBy(21_000);
    expect(
      await new SubmitLiveAnswer(world).execute({ actor: ana.actor, question: 0, choice: 0 }),
    ).toEqual({ ok: false, error: { field: 'answer', code: 'out_of_range' } });

    const system: LiveActor = {
      role: 'system',
      schoolId: s.actor.schoolId,
      sessionId: s.session.id,
    };
    valueOf(await new RevealLiveAnswer(world).execute({ actor: system, question: 0 }));
    expect((await view(world, s.host)).status).toBe('reveal');
    valueOf(await new NextLiveQuestion(world).execute({ actor: s.host }));
    const stale = valueOf(
      await new RevealLiveAnswer(world).execute({ actor: system, question: 0 }),
    );
    expect(stale.status).toBe('question');
  });

  it('the host sees the PIN and the players; a removed player leaves the board', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const ana = await s.join(s.ana.id);
    const ben = await s.join(s.ben.id);
    valueOf(await new RemoveLivePlayer(world).execute({ actor: s.host, playerId: ben.playerId }));
    const hostView = await view(world, s.host);
    expect(hostView.pin).toBe(s.session.pin);
    expect(hostView.players.map((p) => p.firstName)).toEqual(['Ana']);
    expect((await view(world, ana.actor)).pin).toBeNull();
    expect(
      await new RemoveLivePlayer(world).execute({ actor: ana.actor, playerId: ana.playerId }),
    ).toEqual(forbidden);
  });

  it('a self-paced session: each student plays rounds and the host sees their best', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const selfPaced = valueOf(
      await new StartLiveSession(world).execute({
        actor: s.actor,
        gameId: s.game.id,
        classId: s.cls.id,
        kind: 'self_paced',
      }),
    );
    expect(selfPaced.status).toBe('open');
    const joined = valueOf(
      await new JoinLiveSession(world).execute({ pin: selfPaced.pin, studentId: s.ana.id }),
    );
    const ana = valueOf(await new VerifyLiveTicket(world).execute({ ticket: joined.ticket }));
    const round = valueOf(await new StartSelfPacedRound(world).execute({ actor: ana }));
    const perfect = world.gameModes.get(round.mode)?.solve(s.game.content, round.seed);
    const result = valueOf(
      await new FinishSelfPacedRound(world).execute({
        actor: ana,
        mode: round.mode,
        seed: round.seed,
        answers: perfect,
        durationMs: 30_000,
      }),
    );
    expect(result).toMatchObject({ score: 4, total: 4, percent: 100 });
    const host = valueOf(
      await new VerifyLiveTicket(world).execute({
        ticket: valueOf(
          await new OpenLiveHost(world).execute({ actor: s.actor, sessionId: selfPaced.id }),
        ).ticket,
      }),
    );
    expect((await view(world, host)).selfPaced).toEqual([
      { playerId: joined.playerId, firstName: 'Ana', plays: 1, bestPercent: 100 },
    ]);
    const practice = valueOf(
      await new StartSelfPacedRound(world).execute({ actor: ana, practice: [1] }),
    );
    const practised = valueOf(
      await new FinishSelfPacedRound(world).execute({
        actor: ana,
        mode: practice.mode,
        seed: practice.seed,
        answers: [],
        durationMs: 1000,
        practice: [1],
      }),
    );
    expect(practised).toMatchObject({ total: 1, missed: [1] });
    expect(await world.gamePlays.listByGame(s.actor.schoolId, s.game.id)).toHaveLength(1);
    expect(await new StartSelfPacedRound(world).execute({ actor: s.host })).toEqual(forbidden);
    expect(await new StartLiveGame(world).execute({ actor: host })).toEqual({
      ok: false,
      error: { field: 'status', code: 'not_allowed' },
    });
  });
});

describe('Live sessions: supports on the player’s own device', () => {
  /** A game Ana (with supports) and Ben (without) have joined. */
  async function supported(world: World, supports: readonly string[], preview = true) {
    const s = await setUp(world);
    const school = await world.schools.findById(s.actor.schoolId);
    if (school === null) throw new Error('no school');
    await world.schools.save({ ...school, preview });
    valueOf(
      await new SetStudentSupports(world).execute({
        actor: s.actor,
        classId: s.cls.id,
        studentId: s.ana.id,
        supports: [...supports],
        interests: [],
      }),
    );
    const ana = await s.join(s.ana.id);
    const ben = await s.join(s.ben.id);
    return { ...s, anaActor: ana.actor, benActor: ben.actor };
  }

  it('opens the tools the teacher chose for that player only', async () => {
    const world = makeWorld();
    const s = await supported(world, ['easy_font', 'read_aloud', 'calculator', 'extra_time']);
    const ana = await view(world, s.anaActor);
    expect(ana.you?.tools).toMatchObject({
      display: { easyFont: true, largerText: false },
      readAloud: true,
      calculator: true,
      extraTime: true,
    });
    expect(ana.language).toBe(s.game.language);
    const ben = await view(world, s.benActor);
    expect(ben.you?.tools).toMatchObject({ readAloud: false, calculator: false, extraTime: false });
  });

  it('never tells the host or a classmate who has supports', async () => {
    const world = makeWorld();
    const s = await supported(world, ['easy_font', 'extra_time']);
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));
    const host = JSON.stringify(await view(world, s.host));
    for (const secret of ['tools', 'extraTime', 'easyFont']) expect(host).not.toContain(secret);
    const { you, ...shared } = await view(world, s.benActor);
    expect(you?.tools?.display.easyFont).toBe(false);
    for (const secret of ['tools', 'extraTime', 'easyFont']) {
      expect(JSON.stringify(shared)).not.toContain(secret);
    }
  });

  it('extra time: a late right answer earns full points and wins the tie', async () => {
    const world = makeWorld();
    const s = await supported(world, ['extra_time']);
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));
    const choice = rightChoice(s.game, s.session, 0);
    world.clock.advanceBy(15_000);
    const ben = valueOf(
      await new SubmitLiveAnswer(world).execute({ actor: s.benActor, question: 0, choice }),
    );
    const ana = valueOf(
      await new SubmitLiveAnswer(world).execute({ actor: s.anaActor, question: 0, choice }),
    );
    expect(ana.answer.points).toBe(1000);
    // The class has 30 seconds, not 20: Ben answered halfway through.
    expect(ben.answer.points).toBe(750);
  });

  it('gives the whole class the same longer timer when a player has extra time', async () => {
    const world = makeWorld();
    const s = await supported(world, ['extra_time']);
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));
    for (const actor of [s.host, s.anaActor, s.benActor]) {
      expect(await view(world, actor)).toMatchObject({ questionSeconds: 30, timeLeftMs: 30_000 });
    }
    // Past the teacher's 20 seconds, both can still answer.
    world.clock.advanceBy(25_000);
    const choice = rightChoice(s.game, s.session, 0);
    const answer = (actor: LiveActor) =>
      new SubmitLiveAnswer(world).execute({ actor, question: 0, choice });
    expect((await answer(s.benActor)).ok).toBe(true);
    expect((await answer(s.anaActor)).ok).toBe(true);
    // The longer time is worked out per question, never saved over what the teacher set.
    expect(
      (await world.liveSessions.findById(s.actor.schoolId, s.session.id))?.questionSeconds,
    ).toBe(20);
  });

  it('still refuses an answer once the longer timer has ended', async () => {
    const world = makeWorld();
    const s = await supported(world, ['extra_time']);
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));
    world.clock.advanceBy(30_001);
    expect(
      await new SubmitLiveAnswer(world).execute({ actor: s.anaActor, question: 0, choice: 0 }),
    ).toEqual({ ok: false, error: { field: 'answer', code: 'out_of_range' } });
  });

  it('leaves time to hear each question when a player has read-aloud', async () => {
    const world = makeWorld();
    const s = await supported(world, ['read_aloud']);
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));
    const { questionSeconds } = await view(world, s.benActor);
    expect(questionSeconds).toBeGreaterThan(24);
    expect(questionSeconds).toBeLessThan(60);
  });

  it('counts a student who joins late from the next question, not the one on screen', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    valueOf(
      await new SetStudentSupports(world).execute({
        actor: s.actor,
        classId: s.cls.id,
        studentId: s.ana.id,
        supports: ['extra_time'],
        interests: [],
      }),
    );
    await s.join(s.ben.id);
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));
    world.clock.advanceBy(3000);
    await s.join(s.ana.id);
    expect((await view(world, s.host)).questionSeconds).toBe(20);
    valueOf(await new RevealLiveAnswer(world).execute({ actor: s.host }));
    valueOf(await new NextLiveQuestion(world).execute({ actor: s.host }));
    expect((await view(world, s.host)).questionSeconds).toBe(30);
  });

  it('changes nothing in a school with 2.0 turned off', async () => {
    const world = makeWorld();
    const s = await supported(world, ['easy_font', 'extra_time'], false);
    expect((await view(world, s.anaActor)).you?.tools).toBeNull();
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));
    world.clock.advanceBy(10_000);
    const late = valueOf(
      await new SubmitLiveAnswer(world).execute({
        actor: s.anaActor,
        question: 0,
        choice: rightChoice(s.game, s.session, 0),
      }),
    );
    expect(late.answer.points).toBe(750);
  });

  it('reads supports only from the player’s own school', async () => {
    const world = makeWorld();
    const s = await supported(world, ['easy_font', 'extra_time']);
    const profile = await world.studentProfiles.findById(s.actor.schoolId, s.ana.id);
    if (profile === null) throw new Error('no profile');
    await world.studentProfiles.save({
      ...profile,
      schoolId: 'school-other' as never,
    });
    const tools = (await view(world, s.anaActor)).you?.tools;
    expect(tools).toMatchObject({ extraTime: false, display: { easyFont: false } });
  });
});

describe('Live sessions: teams', () => {
  it('a teacher starts a team game; players are spread over the teams as they join', async () => {
    const world = makeWorld();
    const s = await setUp(world, { teamCount: 2 });
    expect(s.session.teamCount).toBe(2);
    await s.join(s.ana.id);
    await s.join(s.ben.id);
    const cara = await s.join(s.cara.id);

    const hostView = await view(world, s.host);
    expect(hostView.teamCount).toBe(2);
    expect(hostView.players.map((p) => [p.firstName, p.team])).toEqual([
      ['Ana', 0],
      ['Ben', 1],
      ['Cara', 0],
    ]);
    expect((await view(world, cara.actor)).you).toMatchObject({ firstName: 'Cara', team: 0 });
  });

  it('a player who rejoins keeps their team', async () => {
    const world = makeWorld();
    const s = await setUp(world, { teamCount: 3 });
    await s.join(s.ana.id);
    const ben = await s.join(s.ben.id);
    const again = valueOf(
      await new JoinLiveSession(world).execute({
        pin: s.session.pin,
        studentId: s.ben.id,
        reconnectToken: ben.reconnectToken,
      }),
    );
    expect((await world.livePlayers.findById(s.actor.schoolId, again.playerId))?.team).toBe(1);
  });

  it("the team board ranks teams by their members' average points", async () => {
    const world = makeWorld();
    const s = await setUp(world, { teamCount: 2 });
    const ana = await s.join(s.ana.id);
    const ben = await s.join(s.ben.id);
    const cara = await s.join(s.cara.id);
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));
    const right = rightChoice(s.game, s.session, 0);
    world.clock.advanceBy(2000);
    valueOf(
      await new SubmitLiveAnswer(world).execute({ actor: ana.actor, question: 0, choice: right }),
    );
    valueOf(
      await new SubmitLiveAnswer(world).execute({ actor: ben.actor, question: 0, choice: right }),
    );
    valueOf(
      await new SubmitLiveAnswer(world).execute({
        actor: cara.actor,
        question: 0,
        choice: right === 0 ? 1 : 0,
      }),
    );

    const board = (await view(world, ana.actor)).teams;
    const anaPoints = (await view(world, ana.actor)).you?.score ?? 0;
    expect(board.map((row) => [row.team, row.members])).toEqual([
      [1, 1],
      [0, 2],
    ]);
    expect(board[1]?.score).toBe(Math.round(anaPoints / 2));
  });

  it('refuses teams in a self-paced session, and has no team board without teams', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    expect(
      await new StartLiveSession(world).execute({
        actor: s.actor,
        gameId: s.game.id,
        classId: s.cls.id,
        kind: 'self_paced',
        teamCount: 2,
      }),
    ).toEqual({ ok: false, error: { field: 'teamCount', code: 'not_allowed' } });
    await s.join(s.ana.id);
    const hostView = await view(world, s.host);
    expect(hostView).toMatchObject({ teamCount: null, teams: [] });
    expect(hostView.players[0]?.team).toBeNull();
  });
});

const mixed: GameContent = {
  kind: 'questions',
  items: [
    { prompt: 'Largest planet?', options: ['Mars', 'Jupiter'], answer: 1 },
    { type: 'typed', prompt: 'Capital of Colombia?', accepted: ['Bogotá'] },
    {
      type: 'slider',
      prompt: 'Grito de Lares?',
      min: 1800,
      max: 1900,
      step: 1,
      answer: 1868,
      margin: 4,
    },
    { type: 'poll', prompt: 'Favourite planet?', options: ['Mars', 'Saturn'] },
  ],
};

describe('Live sessions: typed, slider and poll questions', () => {
  /** Plays every question: Ana answers right (1866 on the slider), Ben wrong, both vote. */
  async function play(world: World) {
    const s = await setUp(world, { content: mixed });
    const ana = await s.join(s.ana.id);
    const ben = await s.join(s.ben.id);
    const cara = await s.join(s.cara.id);
    valueOf(await new RemoveLivePlayer(world).execute({ actor: s.host, playerId: cara.playerId }));
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));
    const answers = {
      'Largest planet?': [{ choice: 0 }, { choice: 0 }],
      'Capital of Colombia?': [{ text: 'bogota' }, { text: 'Lima' }],
      'Grito de Lares?': [{ value: 1866 }, { value: 1890 }],
      'Favourite planet?': [{ choice: 0 }, { choice: 0 }],
    } as const;
    const reveals = [];
    for (let q = 0; q < 4; q += 1) {
      const prompt = (await view(world, s.host)).question?.prompt ?? '';
      const [forAna, given] = answers[prompt as keyof typeof answers];
      const choice = rightChoice(s.game, s.session, q);
      const largest = prompt === 'Largest planet?';
      const right = largest ? { choice } : forAna;
      const forBen = largest ? { choice: 1 - choice } : given;
      valueOf(
        await new SubmitLiveAnswer(world).execute({ actor: ana.actor, question: q, ...right }),
      );
      valueOf(
        await new SubmitLiveAnswer(world).execute({ actor: ben.actor, question: q, ...forBen }),
      );
      reveals.push({ prompt, view: await view(world, s.host), ana: await view(world, ana.actor) });
      valueOf(await new NextLiveQuestion(world).execute({ actor: s.host }));
    }
    return { s, ana, ben, reveals };
  }

  it('scores typed and slider answers, never polls, and keeps polls out of streaks', async () => {
    const world = makeWorld();
    const { reveals } = await play(world);
    const at = (prompt: string) => reveals.find((r) => r.prompt === prompt);
    expect(at('Capital of Colombia?')?.view.reveal).toMatchObject({
      rightAnswer: 'Bogotá',
      stats: { answered: 2, percentCorrect: 50 },
    });
    expect(at('Grito de Lares?')?.view.reveal).toMatchObject({
      rightAnswer: '1868',
      stats: { values: [1866, 1890] },
    });
    expect(at('Favourite planet?')?.view.reveal).toMatchObject({
      rightAnswer: null,
      stats: { percentCorrect: null, distribution: [2, 0] },
    });
    expect(at('Favourite planet?')?.ana.you?.lastAnswer).toEqual({
      correct: false,
      points: 0,
      scored: false,
    });
    const end = reveals.at(-1)?.ana.you;
    expect(end).toMatchObject({ correct: 3, streak: 3 });
  });

  it('never shows what was typed on the live screens', async () => {
    const world = makeWorld();
    const { reveals } = await play(world);
    for (const r of reveals) {
      expect(JSON.stringify([r.view, r.ana])).not.toMatch(/bogota"|"Lima/u);
    }
  });

  it('refuses an answer of the wrong form for the question', async () => {
    const world = makeWorld();
    const s = await setUp(world, { content: mixed });
    const ana = await s.join(s.ana.id);
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));
    const prompt = (await view(world, s.host)).question?.prompt;
    const wrongForm = prompt === 'Capital of Colombia?' ? { value: 3 } : { text: 'x' };
    expect(
      await new SubmitLiveAnswer(world).execute({ actor: ana.actor, question: 0, ...wrongForm }),
    ).toEqual({ ok: false, error: { field: 'answer', code: 'invalid_format' } });
  });

  it('after the game the teacher sees what was typed, grouped, without names', async () => {
    const world = makeWorld();
    const { s } = await play(world);
    const typed = valueOf(
      await new GetLiveTypedAnswers(world).execute({ actor: s.actor, sessionId: s.session.id }),
    );
    expect(typed).toEqual([
      expect.objectContaining({
        prompt: 'Capital of Colombia?',
        answers: [
          { text: 'bogota', count: 1, correct: true },
          { text: 'Lima', count: 1, correct: false },
        ],
      }),
    ]);
  });

  it('after the game each player sees what they missed, and practises it without saving', async () => {
    const world = makeWorld();
    const { s, ana, ben, reveals } = await play(world);
    expect(reveals.every((r) => r.ana.you?.missed === null)).toBe(true);
    expect((await view(world, ana.actor)).you?.missed).toEqual([]);
    expect((await view(world, ben.actor)).you?.missed).toEqual([0, 1, 2]);

    const round = valueOf(
      await new StartLivePractice(world).execute({ actor: ben.actor, practice: [0, 1, 2] }),
    );
    expect(round).toMatchObject({ mode: 'quiz', practice: [0, 1, 2] });
    const answersBefore = await world.liveAnswers.listBySessions(s.actor.schoolId, [s.session.id]);
    const result = valueOf(
      await new FinishLivePractice(world).execute({
        actor: ben.actor,
        mode: round.mode,
        seed: round.seed,
        answers: [],
        practice: [0, 1, 2],
      }),
    );
    expect(result).toMatchObject({ score: 0, total: 3, missed: [0, 1, 2] });
    expect(await world.liveAnswers.listBySessions(s.actor.schoolId, [s.session.id])).toEqual(
      answersBefore,
    );
    expect(await world.gamePlays.listByGame(s.actor.schoolId, s.game.id)).toEqual([]);
    expect(await new StartLivePractice(world).execute({ actor: s.host, practice: [0] })).toEqual(
      forbidden,
    );
  });

  it('practice opens only once the live game has ended', async () => {
    const world = makeWorld();
    const s = await setUp(world, { content: mixed });
    const ana = await s.join(s.ana.id);
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));
    expect(await new StartLivePractice(world).execute({ actor: ana.actor, practice: [0] })).toEqual(
      { ok: false, error: { field: 'status', code: 'not_allowed' } },
    );
  });

  it('typed answers stay hidden until the game ends, and from other teachers', async () => {
    const world = makeWorld();
    const s = await setUp(world, { content: mixed });
    expect(
      await new GetLiveTypedAnswers(world).execute({ actor: s.actor, sessionId: s.session.id }),
    ).toEqual({ ok: false, error: { field: 'session', code: 'not_allowed' } });
    valueOf(await new EndLiveSession(world).execute({ actor: s.host }));
    expect(
      await new GetLiveTypedAnswers(world).execute({
        actor: colleagueOf(s.actor),
        sessionId: s.session.id,
      }),
    ).toEqual(forbidden);
    expect(
      await new GetLiveTypedAnswers(world).execute({
        actor: aUser({
          id: 'outsider' as never,
          schoolId: 'school-x' as never,
          role: 'school_admin',
        }),
        sessionId: s.session.id,
      }),
    ).toEqual(notFound);
  });
});

describe('Live sessions: insights and deleting', () => {
  it('insights show each question’s % correct and each student’s accuracy, never grades', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const ana = await s.join(s.ana.id);
    const ben = await s.join(s.ben.id);
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));
    const right = rightChoice(s.game, s.session, 0);
    valueOf(
      await new SubmitLiveAnswer(world).execute({ actor: ana.actor, question: 0, choice: right }),
    );
    valueOf(
      await new SubmitLiveAnswer(world).execute({
        actor: ben.actor,
        question: 0,
        choice: (right + 1) % 2,
      }),
    );
    valueOf(await new EndLiveSession(world).execute({ actor: s.host }));

    const insights = valueOf(
      await new GetLiveInsights(world).execute({ actor: s.actor, gameId: s.game.id }),
    );
    expect(insights).toMatchObject({ sessions: 1, participants: 2, averageAccuracy: 50 });
    expect(insights.questions).toHaveLength(1);
    expect(insights.questions[0]?.percentCorrect).toBe(50);
    expect(insights.students.map((st) => [st.firstName, st.accuracy])).toEqual([
      ['Ana', 100],
      ['Ben', 0],
    ]);
    expect(await world.grades.listByStudent(s.actor.schoolId, s.ana.id)).toEqual([]);
  });

  it('deleting a session removes its players and answers', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const ana = await s.join(s.ana.id);
    valueOf(await new StartLiveGame(world).execute({ actor: s.host }));
    valueOf(
      await new SubmitLiveAnswer(world).execute({ actor: ana.actor, question: 0, choice: 0 }),
    );
    valueOf(
      await new DeleteLiveSession(world).execute({ actor: s.actor, sessionId: s.session.id }),
    );
    expect(await world.liveSessions.findById(s.actor.schoolId, s.session.id)).toBeNull();
    expect(await world.livePlayers.listBySessions(s.actor.schoolId, [s.session.id])).toEqual([]);
    expect(await world.liveAnswers.listBySessions(s.actor.schoolId, [s.session.id])).toEqual([]);
    expect(
      await new GetLiveView(world).execute({
        actor: { role: 'system', schoolId: s.actor.schoolId, sessionId: 'gone' as LiveSessionId },
      }),
    ).toEqual(notFound);
  });

  it('insights for a game with no sessions are empty', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const other = valueOf(
      await new CreateGame(world).execute({
        actor: s.actor,
        title: 'Stars',
        mode: 'quiz',
        content: sampleGameContent.questions,
      }),
    );
    expect(
      valueOf(await new GetLiveInsights(world).execute({ actor: s.actor, gameId: other.id })),
    ).toMatchObject({ sessions: 0, participants: 0, averageAccuracy: null });
  });
});
