import { describe, expect, it } from 'vitest';
import type { ConsentRequestId, QuestionId, StudentId, User } from '@thp/domain';
import { FakeSubmissionGrader, sampleGameContent } from '@thp/testing';
import {
  AnswerConsent,
  CreateGame,
  FindLiveSessionByPin,
  GradingHandler,
  IssueLinks,
  IssuePortalLink,
  JoinLiveSession,
  ListConsentRequests,
  ListLinks,
  ListSubmissions,
  OpenStudentLink,
  PostConsentRequest,
  RequestAiGrading,
  RequestLearningPath,
  RequestSkillPaths,
  RequestStudentInsight,
  SaveQuestions,
  SetConsentRules,
  StartLiveSession,
  SubmitAnswers,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { groupedClass } from './support-plan-class.ts';
import { makeWorld, type World } from './world.ts';

const forbidden = { ok: false, error: { code: 'forbidden' } };
const consentNeeded = { ok: false, error: { code: 'consent_needed' } };
const noAiPermission = { ok: false, error: { code: 'no_ai_permission' } };

type Setup = Awaited<ReturnType<typeof gradedClass>>;

const setRules = (world: World, actor: User, studentLinks: boolean, aiUse: string) =>
  new SetConsentRules(world).execute({ actor, studentLinks, aiUse });

/** Asks the whole school a question of this kind, and returns its id. */
async function ask(world: World, actor: User, kind: 'data_consent' | 'ai_use') {
  const posted = valueOf(
    await new PostConsentRequest(world).execute({
      actor,
      classId: null,
      kind,
      title: kind,
      details: 'Please answer.',
      dueDate: null,
    }),
  );
  return posted.id;
}

/** The student's family answers in their portal; the clock moves on so a later answer is newer. */
async function familyAnswers(
  world: World,
  setup: Setup,
  studentId: StudentId,
  requestId: ConsentRequestId,
  decision: 'approved' | 'declined',
) {
  const { url } = valueOf(
    await new IssuePortalLink(world).execute({
      actor: setup.actor,
      classId: setup.cls.id,
      studentId,
    }),
  );
  valueOf(
    await new AnswerConsent(world).execute({
      token: url.split('/p/')[1] ?? '',
      requestId,
      decision,
      signedName: 'Laura Zayas',
    }),
  );
  world.clock.advanceBy(60_000);
}

async function studentTokens(world: World, setup: Setup) {
  const issued = valueOf(
    await new IssueLinks(world).execute({ actor: setup.actor, classId: setup.cls.id }),
  );
  return (student: { id: StudentId }) =>
    issued.find((row) => row.student.id === student.id)?.token ?? '';
}

describe("the school's family consent rules", () => {
  it('start off, and only whoever runs the school changes them, with a record of who did', async () => {
    const world = makeWorld();
    const setup = await gradedClass(world);
    const teacher = colleagueOf(setup.actor);
    await world.users.save(teacher);

    expect(await new ListConsentRequests(world).execute({ actor: setup.actor })).toMatchObject({
      canSetRules: true,
      rules: { studentLinks: false, aiUse: 'off' },
    });
    expect(await setRules(world, teacher, true, 'opt_in')).toEqual(forbidden);
    expect((await new ListConsentRequests(world).execute({ actor: teacher })).canSetRules).toBe(
      false,
    );
    expect(await setRules(world, setup.actor, true, 'sometimes')).toEqual({
      ok: false,
      error: { field: 'aiUse', code: 'not_allowed' },
    });

    expect(await setRules(world, setup.actor, true, 'opt_in')).toEqual({
      ok: true,
      value: { studentLinks: true, aiUse: 'opt_in' },
    });
    valueOf(await setRules(world, setup.actor, true, 'opt_in'));
    expect((await new ListConsentRequests(world).execute({ actor: teacher })).rules).toEqual({
      studentLinks: true,
      aiUse: 'opt_in',
    });
    expect(
      world.auditLog.events.filter((event) => event.action === 'consent_rules_changed'),
    ).toEqual([
      expect.objectContaining({ actorId: setup.actor.id, schoolId: setup.actor.schoolId }),
    ]);
  });

  it('keeps a student link closed until the family approves the use of student information', async () => {
    const world = makeWorld();
    const setup = await gradedClass(world);
    const tokenOf = await studentTokens(world, setup);
    const open = (student: { id: StudentId }) =>
      new OpenStudentLink(world).execute({ token: tokenOf(student) });
    const waiting = async () =>
      valueOf(await new ListLinks(world).execute({ actor: setup.actor, classId: setup.cls.id }))
        .filter((row) => row.waitingForConsent)
        .map((row) => row.student.firstName);

    expect((await open(setup.ana)).ok).toBe(true);
    expect(await waiting()).toEqual([]);

    valueOf(await setRules(world, setup.actor, true, 'off'));
    expect(await open(setup.ana)).toEqual(consentNeeded);
    expect(await waiting()).toEqual(['Ben', 'Cara', 'Ana']);

    const data = await ask(world, setup.actor, 'data_consent');
    await familyAnswers(world, setup, setup.ana.id, data, 'approved');
    expect((await open(setup.ana)).ok).toBe(true);
    expect(await open(setup.ben)).toEqual(consentNeeded);
    expect(await waiting()).toEqual(['Ben', 'Cara']);

    await familyAnswers(world, setup, setup.ana.id, data, 'declined');
    expect(await open(setup.ana)).toEqual(consentNeeded);
  });

  it('leaves students without consent out of live games', async () => {
    const world = makeWorld();
    const setup = await gradedClass(world);
    valueOf(await setRules(world, setup.actor, true, 'off'));
    await familyAnswers(
      world,
      setup,
      setup.ana.id,
      await ask(world, setup.actor, 'data_consent'),
      'approved',
    );
    const game = valueOf(
      await new CreateGame(world).execute({
        actor: setup.actor,
        title: 'Planets',
        mode: 'quiz',
        content: sampleGameContent.questions,
        classId: setup.cls.id,
      }),
    );
    const session = valueOf(
      await new StartLiveSession(world).execute({
        actor: setup.actor,
        gameId: game.id,
        classId: setup.cls.id,
        kind: 'live',
      }),
    );

    const lobby = valueOf(await new FindLiveSessionByPin(world).execute({ pin: session.pin }));
    expect(lobby.names.map((n) => n.studentId)).toEqual([setup.ana.id]);
    expect(
      await new JoinLiveSession(world).execute({ pin: session.pin, studentId: setup.ben.id }),
    ).toEqual({ ok: false, error: { code: 'not_found' } });
    expect(
      (await new JoinLiveSession(world).execute({ pin: session.pin, studentId: setup.ana.id })).ok,
    ).toBe(true);
  });
});

describe('AI use with family permission', () => {
  const questions = [
    { id: 'q1' as QuestionId, type: 'short_answer' as const, prompt: 'Why?', points: 6 },
  ];

  /** Ana and Ben hand in an open answer. */
  async function handedIn(world: World) {
    const setup = await gradedClass(world);
    const assignment = await setup.assign('Space quiz', 'Pruebas cortas', 100, '2026-09-30');
    const base = { actor: setup.actor, classId: setup.cls.id, assignmentId: assignment.id };
    valueOf(await new SaveQuestions(world).execute({ ...base, questions }));
    const tokenOf = await studentTokens(world, setup);
    for (const student of [setup.ana, setup.ben]) {
      valueOf(
        await new SubmitAnswers(world).execute({
          token: tokenOf(student),
          assignmentId: assignment.id,
          answers: { q1: 'Because the Earth spins' },
        }),
      );
    }
    return { setup, base };
  }

  it('drafts grades only for students whose family said yes, when families opt in', async () => {
    const world = makeWorld();
    const { setup, base } = await handedIn(world);
    valueOf(await setRules(world, setup.actor, false, 'opt_in'));
    const allowed = async () =>
      valueOf(await new ListSubmissions(world).execute(base))
        .rows.filter((row) => row.aiAllowed)
        .map((row) => row.student.firstName);

    expect(await allowed()).toEqual([]);
    expect(await new RequestAiGrading(world).execute(base)).toEqual(noAiPermission);

    await familyAnswers(
      world,
      setup,
      setup.ana.id,
      await ask(world, setup.actor, 'ai_use'),
      'approved',
    );
    expect(await allowed()).toEqual(['Ana']);
    const job = valueOf(await new RequestAiGrading(world).execute(base));
    expect(job?.payload).toMatchObject({ studentIds: [setup.ana.id] });
    const grader = new FakeSubmissionGrader(0.5);
    if (job === null) throw new Error('no job');
    valueOf(await new GradingHandler({ ...world, grader }).handle(job));
    expect(grader.requests).toHaveLength(1);
  });

  it('drafts for everyone except families who said no, when families opt out', async () => {
    const world = makeWorld();
    const { setup, base } = await handedIn(world);
    valueOf(await setRules(world, setup.actor, false, 'opt_out'));
    await familyAnswers(
      world,
      setup,
      setup.ben.id,
      await ask(world, setup.actor, 'ai_use'),
      'declined',
    );

    const job = valueOf(await new RequestAiGrading(world).execute(base));
    expect(job?.payload).toMatchObject({ studentIds: [setup.ana.id] });
  });

  it('skips students whose family said no in paths suggested from skills', async () => {
    const world = makeWorld();
    const setup = await groupedClass(world);
    valueOf(await setRules(world, setup.actor, false, 'opt_out'));
    await familyAnswers(
      world,
      setup,
      setup.ben.id,
      await ask(world, setup.actor, 'ai_use'),
      'declined',
    );
    const skillPaths = (studentIds: readonly StudentId[]) =>
      new RequestSkillPaths(world).execute({
        actor: setup.actor,
        classId: setup.cls.id,
        studentIds,
        subject: 'math',
        grade: '4',
      });
    expect(valueOf(await skillPaths([setup.ana.id, setup.ben.id])).map((j) => j.payload)).toEqual([
      expect.objectContaining({ studentId: setup.ana.id }),
    ]);
    expect(await skillPaths([setup.ben.id])).toEqual(noAiPermission);
  });

  it('skips students without permission in learning paths and student insights', async () => {
    const world = makeWorld();
    const setup = await gradedClass(world);
    valueOf(await setRules(world, setup.actor, false, 'opt_in'));
    await familyAnswers(
      world,
      setup,
      setup.cara.id,
      await ask(world, setup.actor, 'ai_use'),
      'approved',
    );
    const paths = (studentId?: StudentId) =>
      new RequestLearningPath(world).execute({
        actor: setup.actor,
        classId: setup.cls.id,
        subject: 'math',
        grade: '4',
        lessonCount: 3,
        ...(studentId === undefined ? {} : { studentId }),
      });
    const insight = (studentId: StudentId) =>
      new RequestStudentInsight(world).execute({
        actor: setup.actor,
        classId: setup.cls.id,
        studentId,
        timeZone: 'America/Puerto_Rico',
      });

    expect(valueOf(await paths()).map((job) => job.payload)).toEqual([
      expect.objectContaining({ studentId: setup.cara.id }),
    ]);
    expect(await paths(setup.ana.id)).toEqual(noAiPermission);
    expect(await insight(setup.ana.id)).toEqual(noAiPermission);
    expect((await insight(setup.cara.id)).ok).toBe(true);
  });

  it('changes nothing while the rule is off', async () => {
    const world = makeWorld();
    const { base } = await handedIn(world);
    const job = valueOf(await new RequestAiGrading(world).execute(base));
    expect(job?.payload).not.toHaveProperty('studentIds');
  });
});
