import { describe, expect, it } from 'vitest';
import type { AdaptedGameText, Game, GameContent, StudentId } from '@thp/domain';
import { FakeGameAdapter, sampleGameContent } from '@thp/testing';
import {
  ApproveGameAdaptation,
  AssignGameHomework,
  CreateGame,
  DeleteGameVersion,
  FinishGameRound,
  GameAdaptationHandler,
  GetGameAdaptationDraft,
  GetHomeworkProgress,
  GetLiveView,
  IssueLinks,
  JoinLiveSession,
  ListApprovals,
  ListGameVersions,
  OpenLiveHost,
  RequestGameAdaptation,
  SetStudentSupports,
  StartGameRound,
  StartLiveGame,
  StartLiveSession,
  StartSelfPacedRound,
  UpdateGame,
  VerifyLiveTicket,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, type World } from './world.ts';

const notFound = { ok: false, error: { code: 'not_found' } };
const adapted = '(adapted)';

/** The planets quiz shared with Ana and Ben's class, with their links. */
async function sharedQuiz(world: World, content: GameContent = sampleGameContent.questions) {
  const setup = await gradedClass(world);
  const game = valueOf(
    await new CreateGame(world).execute({
      actor: setup.actor,
      title: 'Planets',
      mode: 'quiz',
      content,
      classId: setup.cls.id,
    }),
  );
  const issued = valueOf(
    await new IssueLinks(world).execute({ actor: setup.actor, classId: setup.cls.id }),
  );
  const tokenOf = (name: string) =>
    issued.find((row) => row.student.firstName === name)?.token ?? '';
  const supports = async (studentId: StudentId, list: string[]) =>
    valueOf(
      await new SetStudentSupports(world).execute({
        actor: setup.actor,
        classId: setup.cls.id,
        studentId,
        supports: list,
        interests: [],
      }),
    );
  const ref = { actor: setup.actor, gameId: game.id };
  return { ...setup, game, ref, supports, anaToken: tokenOf('Ana'), benToken: tokenOf('Ben') };
}

/** Runs the queued job the way the worker does. */
async function runJob(world: World) {
  const claimed = await world.jobs.claimNext(['game.adapt']);
  if (claimed === null) throw new Error('no job');
  const result = await new GameAdaptationHandler(world).handle(claimed);
  if (result.ok) await world.jobs.complete(claimed.id, result.value);
  else await world.jobs.fail(claimed.id, result.error.code);
  return result;
}

async function drafted(world: World, areas = ['reading']) {
  const s = await sharedQuiz(world);
  await s.supports(s.ana.id, ['easy_font']);
  await s.supports(s.ben.id, ['small_group']);
  const job = valueOf(await new RequestGameAdaptation(world).execute({ ...s.ref, areas }));
  valueOf(await runJob(world));
  const draft = valueOf(
    await new GetGameAdaptationDraft(world).execute({ actor: s.actor, jobId: job.id }),
  );
  return { ...s, job, draft };
}

const approve = (
  world: World,
  s: Awaited<ReturnType<typeof drafted>>,
  studentIds: readonly StudentId[],
  text: AdaptedGameText = s.draft.text,
) =>
  new ApproveGameAdaptation(world).execute({ actor: s.actor, jobId: s.job.id, text, studentIds });

const roundText = async (world: World, token: string, game: Game) =>
  JSON.stringify(valueOf(await new StartGameRound(world).execute({ token, gameId: game.id })).view);

describe('Adapt a game for chosen students', () => {
  it('sends the AI the kind and wording only: no answers, explanations, students or class', async () => {
    const world = makeWorld();
    const s = await drafted(world);

    expect(s.job.kind).toBe('game.adapt');
    const [sent] = world.gameAdapter.requests;
    expect(sent).toEqual({
      title: 'Planets',
      areas: ['reading'],
      language: s.actor.language,
      text: {
        kind: 'questions',
        items: [
          { index: 0, text: 'Which is the largest planet?', options: ['Mars', 'Jupiter', 'Venus'] },
          { index: 1, text: 'Which planet is closest to the Sun?', options: ['Mercury', 'Earth'] },
          { index: 2, text: 'Which is the red planet?', options: ['Saturn', 'Mars', 'Neptune'] },
          { index: 3, text: 'Which planet has rings?', options: ['Saturn', 'Mercury', 'Venus'] },
        ],
      },
    });
    for (const hidden of ['more massive', 'Ana', 'Zayas', 'answer', s.cls.id]) {
      expect(JSON.stringify(sent)).not.toContain(hidden);
    }
  });

  it('shows the draft beside the original, suggesting students whose supports match', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    expect(s.draft).toMatchObject({ areas: ['reading'], current: true, suggested: [s.ana.id] });
    expect(s.draft.game.id).toBe(s.game.id);
    expect(s.draft.text.items[0]?.text).toBe(`Which is the largest planet? ${adapted}`);
    expect(s.draft.students.map((student) => student.firstName)).toEqual(['Ana', 'Ben', 'Cara']);
    // Another teacher cannot open it.
    const other = colleagueOf(s.actor);
    expect(
      await new GetGameAdaptationDraft(world).execute({ actor: other, jobId: s.job.id }),
    ).toEqual(notFound);
  });

  it('refuses no area, pairs and groups, a game not shared with a class, and another teacher', async () => {
    const world = makeWorld();
    const s = await sharedQuiz(world);
    const request = (input: Partial<{ areas: string[]; gameId: Game['id'] }> = {}) =>
      new RequestGameAdaptation(world).execute({ ...s.ref, areas: ['reading'], ...input });
    expect(await request({ areas: [] })).toEqual({
      ok: false,
      error: { field: 'areas', code: 'required' },
    });
    expect(await request({ areas: ['classroom'] })).toEqual({
      ok: false,
      error: { field: 'areas', code: 'not_allowed' },
    });
    const pairs = valueOf(
      await new CreateGame(world).execute({
        actor: s.actor,
        title: 'Planet words',
        mode: 'memory',
        content: sampleGameContent.pairs,
        classId: s.cls.id,
      }),
    );
    expect(await request({ gameId: pairs.id })).toEqual({
      ok: false,
      error: { code: 'game_not_adaptable' },
    });
    const unshared = valueOf(
      await new CreateGame(world).execute({
        actor: s.actor,
        title: 'Moons',
        mode: 'quiz',
        content: sampleGameContent.questions,
      }),
    );
    expect(await request({ gameId: unshared.id })).toEqual({
      ok: false,
      error: { code: 'game_not_shared' },
    });
    const other = colleagueOf(s.actor);
    expect(
      await new RequestGameAdaptation(world).execute({
        actor: other,
        gameId: s.game.id,
        areas: ['reading'],
      }),
    ).toEqual({ ok: false, error: { code: 'forbidden' } });
    expect(world.gameAdapter.requests).toEqual([]);
  });

  it('fails the job when the AI cannot write a usable version', async () => {
    const world = makeWorld();
    world.gameAdapter = new FakeGameAdapter('invalid_output');
    const s = await sharedQuiz(world);
    valueOf(await new RequestGameAdaptation(world).execute({ ...s.ref, areas: ['reading'] }));
    expect(await runJob(world)).toEqual({ ok: false, error: { code: 'invalid_output' } });
  });

  it('gives the chosen students their version with no label, the same answers and scores', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const version = valueOf(await approve(world, s, [s.ana.id]));
    expect(version).toMatchObject({
      gameId: s.game.id,
      studentIds: [s.ana.id],
      areas: ['reading'],
    });

    expect(await roundText(world, s.anaToken, s.game)).toContain(adapted);
    expect(await roundText(world, s.benToken, s.game)).not.toContain(adapted);

    // The original's answers score Ana's version: every answer stays in its place.
    const round = valueOf(
      await new StartGameRound(world).execute({ token: s.anaToken, gameId: s.game.id }),
    );
    const perfect = world.gameModes.get(round.mode)?.solve(s.game.content, round.seed);
    const result = valueOf(
      await new FinishGameRound(world).execute({
        token: s.anaToken,
        gameId: s.game.id,
        mode: round.mode,
        seed: round.seed,
        answers: perfect,
        durationMs: 1000,
      }),
    );
    expect(result.percent).toBe(100);

    // The approval is logged under the game's title, never the students.
    const approvals = valueOf(
      await new ListApprovals(world).execute({
        actor: s.actor,
        schoolId: s.actor.schoolId,
        filter: {},
      }),
    );
    expect(approvals.rows[0]?.event).toMatchObject({
      action: 'ai_game_version_approved',
      targetId: s.game.id,
      classId: s.cls.id,
      count: 1,
    });
    expect(approvals.rows[0]?.item).toEqual({ kind: 'title', text: 'Planets' });
  });

  it('marks students with a version on the homework progress page', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    valueOf(await approve(world, s, [s.ana.id]));
    const homework = valueOf(
      await new AssignGameHomework(world).execute({
        ...s.ref,
        dueAt: new Date(world.clock.now().getTime() + 4 * 24 * 60 * 60 * 1000),
      }),
    );
    const progress = valueOf(
      await new GetHomeworkProgress(world).execute({ actor: s.actor, homeworkId: homework.id }),
    );
    expect(progress.students.map((row) => [row.name, row.adapted])).toEqual([
      ['Ana Zayas', true],
      ['Ben Acosta', false],
      ['Cara Morales', false],
    ]);
  });

  it('shows a live player their version on their own device, while the host sees the original', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    valueOf(await approve(world, s, [s.ana.id]));
    const session = valueOf(
      await new StartLiveSession(world).execute({
        ...s.ref,
        classId: s.cls.id,
        kind: 'live',
      }),
    );
    const actorOf = async (studentId: StudentId) => {
      const joined = valueOf(
        await new JoinLiveSession(world).execute({ pin: session.pin, studentId }),
      );
      return valueOf(await new VerifyLiveTicket(world).execute({ ticket: joined.ticket }));
    };
    const ana = await actorOf(s.ana.id);
    const ben = await actorOf(s.ben.id);
    const host = valueOf(
      await new VerifyLiveTicket(world).execute({
        ticket: valueOf(
          await new OpenLiveHost(world).execute({ actor: s.actor, sessionId: session.id }),
        ).ticket,
      }),
    );
    valueOf(await new StartLiveGame(world).execute({ actor: host }));
    const prompt = async (actor: typeof host) =>
      valueOf(await new GetLiveView(world).execute({ actor })).question?.prompt ?? '';
    expect(await prompt(ana)).toContain(adapted);
    expect(await prompt(ben)).not.toContain(adapted);
    expect(await prompt(host)).not.toContain(adapted);
  });

  it('gives a self-paced player their version', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    valueOf(await approve(world, s, [s.ana.id]));
    const session = valueOf(
      await new StartLiveSession(world).execute({
        ...s.ref,
        classId: s.cls.id,
        kind: 'self_paced',
      }),
    );
    const joined = valueOf(
      await new JoinLiveSession(world).execute({ pin: session.pin, studentId: s.ana.id }),
    );
    const actor = valueOf(await new VerifyLiveTicket(world).execute({ ticket: joined.ticket }));
    const round = valueOf(await new StartSelfPacedRound(world).execute({ actor }));
    expect(JSON.stringify(round.view)).toContain(adapted);
  });

  it('moves a student out of another version, and lists and deletes versions', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const first = valueOf(await approve(world, s, [s.ana.id, s.ben.id]));
    const second = valueOf(await approve(world, s, [s.ana.id]));
    const listed = valueOf(await new ListGameVersions(world).execute(s.ref));
    expect(listed.map((row) => [row.version.id, row.version.studentIds, row.current])).toEqual([
      [first.id, [s.ben.id], true],
      [second.id, [s.ana.id], true],
    ]);
    valueOf(await new DeleteGameVersion(world).execute({ ...s.ref, versionId: second.id }));
    expect(await roundText(world, s.anaToken, s.game)).not.toContain(adapted);
    expect(await new DeleteGameVersion(world).execute({ ...s.ref, versionId: second.id })).toEqual(
      notFound,
    );
  });

  it('pauses a version once the original’s wording changes, and refuses a stale draft', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    valueOf(await approve(world, s, [s.ana.id]));
    const content = sampleGameContent.questions;
    valueOf(
      await new UpdateGame(world).execute({
        ...s.ref,
        changes: {
          content: {
            ...content,
            items: content.items.map((item, i) =>
              i === 0 ? { ...item, prompt: 'Which planet is the biggest?' } : item,
            ),
          },
        },
      }),
    );
    expect(await roundText(world, s.anaToken, s.game)).not.toContain(adapted);
    expect(valueOf(await new ListGameVersions(world).execute(s.ref))[0]?.current).toBe(false);
    expect(await approve(world, s, [s.ana.id])).toEqual({
      ok: false,
      error: { code: 'game_changed' },
    });
  });

  it('refuses an edit that breaks the game, an empty group and a student from another class', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const broken = {
      items: s.draft.text.items.map((item, i) =>
        i === 0 ? { ...item, options: ['Mars', 'mars', 'Venus'] } : item,
      ),
    };
    expect(await approve(world, s, [s.ana.id], broken)).toEqual({
      ok: false,
      error: { code: 'game_adaptation_invalid' },
    });
    expect(await approve(world, s, [])).toEqual({ ok: false, error: { code: 'empty_group' } });
    expect(await approve(world, s, ['student-elsewhere' as StudentId])).toEqual(notFound);
    expect(valueOf(await new ListGameVersions(world).execute(s.ref))).toEqual([]);
  });

  it('keeps every school’s versions to itself', async () => {
    const world = makeWorld();
    const s = await drafted(world);
    const version = valueOf(await approve(world, s, [s.ana.id]));
    const stranger = (await gradedClass(world, 'stranger@school.test')).actor;
    expect(
      await new ListGameVersions(world).execute({ actor: stranger, gameId: s.game.id }),
    ).toEqual(notFound);
    expect(
      await new DeleteGameVersion(world).execute({
        actor: stranger,
        gameId: s.game.id,
        versionId: version.id,
      }),
    ).toEqual(notFound);
    expect(
      await new GetGameAdaptationDraft(world).execute({ actor: stranger, jobId: s.job.id }),
    ).toEqual(notFound);
  });
});
