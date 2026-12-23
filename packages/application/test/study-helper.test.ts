import { describe, expect, it } from 'vitest';
import { setSchoolFeatures, type QuestionId } from '@thp/domain';
import { aLearningPath, FakeStudyHelperWriter } from '@thp/testing';
import {
  AskStudyHelper,
  CreatePlan,
  GetClassStudyHelper,
  IssueLinks,
  OpenStudyHelper,
  RunNextStudyHelperTurn,
  SaveQuestions,
  SaveStudyHelperSettings,
  SetAssignmentStandards,
  SetStudentStudyHelper,
  SweepOldHelperTurns,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { advanceDays, makeWorld, type World } from './world.ts';

const notFound = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

const rl = 'CCSS.ELA-Literacy.RL.3.2';
const nf = 'CCSS.Math.Content.3.NF.A.3';
const oa = 'CCSS.Math.Content.3.OA.A.1';
const done = 'CCSS.Math.Content.3.MD.A.1';

/**
 * A preview school's class with the helper on: this week's plan covers rl, Ana has an open quiz
 * on nf, a graded one on `done`, and an assigned learning path on oa.
 */
async function helperClass(
  world: World,
  options: { on?: boolean; preview?: boolean; email?: string } = {},
) {
  const s = await gradedClass(world, options.email);
  const school = await world.schools.findById(s.actor.schoolId);
  if (school === null) throw new Error('no school');
  await world.schools.save({ ...school, preview: options.preview ?? true });
  const base = { actor: s.actor, classId: s.cls.id };
  valueOf(
    await new CreatePlan(world).execute({
      ...base,
      body: { kind: 'weekly', weeks: [{ weekStart: '2026-08-31', standards: [rl] }] },
    }),
  );
  const quiz = async (title: string, code: string) => {
    const assignment = await s.assign(title, 'Pruebas cortas', 10);
    const ref = { ...base, assignmentId: assignment.id };
    valueOf(await new SetAssignmentStandards(world).execute({ ...ref, standards: [code] }));
    valueOf(
      await new SaveQuestions(world).execute({
        ...ref,
        questions: [
          {
            id: 'q1' as QuestionId,
            type: 'short_answer' as const,
            prompt: `${title}: explain your answer.`,
            modelAnswer: 'Because the parts are bigger.',
            points: 10,
            standards: [code],
          },
        ],
      }),
    );
    return assignment;
  };
  await quiz('Fractions check', nf);
  const measured = await quiz('Measuring time', done);
  await s.grade(measured.id, [{ studentId: s.ana.id, status: 'graded', score: 9 }]);
  await world.learningPaths.save(
    aLearningPath({
      schoolId: s.actor.schoolId,
      classId: s.cls.id,
      studentId: s.ana.id,
      teacherId: s.actor.id,
      standards: [oa],
      status: 'assigned',
    }),
  );
  if (options.on ?? true) {
    valueOf(
      await new SaveStudyHelperSettings(world).execute({
        ...base,
        enabled: true,
        dailyLimit: 3,
        timeZone: 'America/Puerto_Rico',
      }),
    );
  }
  const issued = valueOf(await new IssueLinks(world).execute(base));
  const tokenOf = (name: string) =>
    issued.find((row) => row.student.firstName === name)?.token ?? '';
  return { ...s, base, anaToken: tokenOf('Ana'), benToken: tokenOf('Ben') };
}

const open = (world: World, token: string) => new OpenStudyHelper(world).execute({ token });
const ask = (world: World, token: string, message: string, standard = nf) =>
  new AskStudyHelper(world).execute({ token, standard, message, language: 'en' });
const runTurns = async (world: World, writer = world.studyHelper) => {
  const run = new RunNextStudyHelperTurn({ ...world, studyHelper: writer });
  while ((await run.execute()) !== 'idle');
};

describe('Study helper for students', () => {
  it('stays closed until the teacher turns it on, and is not there outside the preview', async () => {
    const world = makeWorld();
    const s = await helperClass(world, { on: false });
    expect(valueOf(await open(world, s.anaToken))).toMatchObject({ open: false });
    expect(await ask(world, s.anaToken, 'Help?')).toEqual(forbidden);

    const other = makeWorld();
    const outside = await helperClass(other, { preview: false });
    expect(await open(other, outside.anaToken)).toEqual(notFound);
    expect(await open(world, 'not-a-token')).toEqual(notFound);
  });

  it('offers this week’s planned standards, open assignments’ and the learning path’s', async () => {
    const world = makeWorld();
    const s = await helperClass(world);
    const view = valueOf(await open(world, s.anaToken));
    expect(view).toMatchObject({ open: true, firstName: 'Ana', left: 3, limit: 3, waiting: false });
    expect(view.topics.map((topic) => topic.code)).toEqual([rl, nf, oa]);
    expect(view.topics[0]?.description).not.toBeNull();
  });

  it('answers a question in the worker, sending nothing that identifies the student', async () => {
    const world = makeWorld();
    const s = await helperClass(world);
    valueOf(await ask(world, s.anaToken, 'I am Ana Zayas, ana@example.com. Why is 1/2 bigger?'));
    expect(valueOf(await open(world, s.anaToken))).toMatchObject({ waiting: true, left: 2 });

    await runTurns(world);

    const view = valueOf(await open(world, s.anaToken));
    expect(view.waiting).toBe(false);
    expect(view.turns).toMatchObject([
      {
        standard: nf,
        message: 'I am Ana Zayas, [removed]. Why is 1/2 bigger?',
        status: 'answered',
        kind: 'help',
        reply: `What do you already know about ${nf}?`,
      },
    ]);
    const [sent] = world.studyHelper.requests;
    expect(sent).toMatchObject({
      subject: null,
      language: 'en',
      topic: { code: nf },
      avoid: ['Fractions check: explain your answer.'],
      history: [],
      supports: [],
    });
    expect(sent?.standards.map((topic) => topic.code)).toEqual([rl, nf, oa]);
    const leaked = JSON.stringify({ ...sent, message: '' });
    for (const secret of ['Zayas', s.ana.id, s.cls.id, s.actor.schoolId, 'Ciencias']) {
      expect(leaked).not.toContain(secret);
    }
  });

  it('explains in the way the student’s support areas call for, sending the areas only', async () => {
    const world = makeWorld();
    const s = await helperClass(world);
    await world.studentProfiles.save({
      id: s.ana.id,
      schoolId: s.actor.schoolId,
      supports: ['one_at_a_time', 'easy_font', 'seating'],
      interests: [],
      shared: [],
      updatedAt: null,
    });
    valueOf(await ask(world, s.anaToken, 'Why is 1/2 bigger?'));
    await runTurns(world);
    expect(world.studyHelper.requests[0]?.supports).toEqual(['reading', 'attention']);
    expect(JSON.stringify(world.studyHelper.requests)).not.toMatch(/one_at_a_time|easy_font/u);
  });

  it('sends the last exchanges as context for a follow-up', async () => {
    const world = makeWorld();
    const s = await helperClass(world);
    valueOf(await ask(world, s.anaToken, 'What is a fraction?'));
    await runTurns(world);
    world.clock.advanceBy(60_000);
    valueOf(await ask(world, s.anaToken, 'And 1/3?'));
    await runTurns(world);

    expect(world.studyHelper.requests[1]?.history).toEqual([
      { from: 'student', text: 'What is a fraction?' },
      { from: 'helper', text: `What do you already know about ${nf}?` },
    ]);
  });

  it('takes one question at a time, up to the teacher’s daily limit, and none on another topic', async () => {
    const world = makeWorld();
    const s = await helperClass(world);
    valueOf(await ask(world, s.anaToken, 'One?'));
    expect(await ask(world, s.anaToken, 'Two?')).toEqual({
      ok: false,
      error: { code: 'rate_limited' },
    });
    await runTurns(world);
    for (const message of ['Two?', 'Three?']) {
      valueOf(await ask(world, s.anaToken, message));
      await runTurns(world);
    }
    expect(valueOf(await open(world, s.anaToken)).left).toBe(0);
    expect(await ask(world, s.anaToken, 'Four?')).toEqual({
      ok: false,
      error: { code: 'rate_limited' },
    });
    expect(await ask(world, s.anaToken, 'Help', done)).toEqual(notFound);
    expect(await ask(world, s.benToken, 'Help', 'CCSS.Math.Content.5.G.A.1')).toEqual(notFound);
    expect(await ask(world, s.benToken, '   ')).toMatchObject({
      ok: false,
      error: { field: 'message', code: 'required' },
    });

    advanceDays(world, 1);
    expect(valueOf(await open(world, s.anaToken)).left).toBe(3);
  });

  it('does not count a question the AI could not answer', async () => {
    const world = makeWorld();
    const s = await helperClass(world);
    valueOf(await ask(world, s.anaToken, 'Why?'));
    await runTurns(world, new FakeStudyHelperWriter('ai_unavailable'));
    expect(valueOf(await open(world, s.anaToken))).toMatchObject({
      left: 3,
      waiting: false,
      turns: [{ status: 'failed', reply: null }],
    });
  });

  it('keeps no AI words for a wellbeing concern, and flags it for the teacher', async () => {
    const world = makeWorld();
    const s = await helperClass(world);
    world.studyHelper.kind = 'concern';
    valueOf(await ask(world, s.anaToken, 'Someone at home hurts me.'));
    await runTurns(world);

    expect(valueOf(await open(world, s.anaToken)).turns).toMatchObject([
      { kind: 'concern', reply: null, status: 'answered' },
    ]);
    const page = valueOf(await new GetClassStudyHelper(world).execute(s.base));
    expect(page.students[0]).toMatchObject({ name: 'Ana Zayas', flag: 'concern' });
  });

  it('stops when the school’s plan ends or the school turned AI off', async () => {
    const world = makeWorld();
    const s = await helperClass(world);
    const school = await world.schools.findById(s.actor.schoolId);
    if (school === null) throw new Error('no school');
    await world.schools.save(setSchoolFeatures(school, { ai: false, studentFlags: true }));
    expect(valueOf(await open(world, s.anaToken))).toMatchObject({ open: false });
    expect(await ask(world, s.anaToken, 'Help?')).toEqual(forbidden);

    await world.schools.save(school);
    advanceDays(world, 8);
    expect(await open(world, s.anaToken)).toEqual({ ok: false, error: { code: 'plan_ended' } });
  });

  it('deletes questions a year old', async () => {
    const world = makeWorld();
    const s = await helperClass(world);
    valueOf(await ask(world, s.anaToken, 'Old question?'));
    advanceDays(world, 366);
    expect(await new SweepOldHelperTurns(world).execute()).toBe(1);
    expect(await world.studyHelperTurns.listByClass(s.actor.schoolId, s.cls.id)).toEqual([]);
  });
});

describe('Study helper for teachers', () => {
  it('shows every student’s conversation, and turns the helper off for one student', async () => {
    const world = makeWorld();
    const s = await helperClass(world);
    valueOf(await ask(world, s.anaToken, 'Why is 1/2 bigger?'));
    await runTurns(world);
    world.studyHelper.kind = 'off_topic';
    for (const message of ['Football?', 'Games?', 'Music?']) {
      world.clock.advanceBy(60_000);
      valueOf(await ask(world, s.benToken, message, nf));
      await runTurns(world);
    }

    const page = valueOf(await new GetClassStudyHelper(world).execute(s.base));
    expect(page.settings).toMatchObject({ enabled: true, dailyLimit: 3 });
    expect(page.students.map((row) => [row.name, row.flag, row.on, row.turns.length])).toEqual([
      ['Ben Acosta', 'off_topic', true, 3],
      ['Ana Zayas', null, true, 1],
      ['Cara Morales', null, true, 0],
    ]);

    valueOf(
      await new SetStudentStudyHelper(world).execute({ ...s.base, studentId: s.ana.id, on: false }),
    );
    expect(valueOf(await open(world, s.anaToken))).toMatchObject({ open: false });
    expect(await ask(world, s.anaToken, 'Help?')).toEqual(forbidden);
    expect(valueOf(await open(world, s.benToken))).toMatchObject({ open: true });
  });

  it('does not answer a waiting question once the helper is turned off for the student', async () => {
    const world = makeWorld();
    const s = await helperClass(world);
    valueOf(await ask(world, s.anaToken, 'Why?'));
    valueOf(
      await new SetStudentStudyHelper(world).execute({ ...s.base, studentId: s.ana.id, on: false }),
    );
    await runTurns(world);
    expect(world.studyHelper.requests).toEqual([]);
    expect((await world.studyHelperTurns.listByClass(s.actor.schoolId, s.cls.id))[0]?.status).toBe(
      'failed',
    );
  });

  it('starts off at 20 questions a day and refuses a limit above 20', async () => {
    const world = makeWorld();
    const s = await helperClass(world, { on: false });
    expect(valueOf(await new GetClassStudyHelper(world).execute(s.base)).settings).toMatchObject({
      enabled: false,
      dailyLimit: 20,
    });
    expect(
      await new SaveStudyHelperSettings(world).execute({
        ...s.base,
        enabled: true,
        dailyLimit: 25,
        timeZone: 'UTC',
      }),
    ).toMatchObject({ ok: false, error: { field: 'dailyLimit', code: 'out_of_range' } });
  });

  it('lets only the class’s teacher or an admin in, and never another school', async () => {
    const world = makeWorld();
    const s = await helperClass(world);
    const colleague = colleagueOf(s.actor);
    await world.users.save(colleague);
    const asColleague = { actor: colleague, classId: s.cls.id };
    expect(await new GetClassStudyHelper(world).execute(asColleague)).toEqual(forbidden);
    expect(
      await new SaveStudyHelperSettings(world).execute({
        ...asColleague,
        enabled: false,
        dailyLimit: 5,
        timeZone: 'UTC',
      }),
    ).toEqual(forbidden);

    const other = await helperClass(world, { email: 'other@school.edu' });
    expect(
      await new GetClassStudyHelper(world).execute({ actor: other.actor, classId: s.cls.id }),
    ).toEqual(notFound);
    expect(
      await new SetStudentStudyHelper(world).execute({
        ...other.base,
        studentId: s.ana.id,
        on: false,
      }),
    ).toEqual(notFound);
  });

  it('refuses to turn the helper on when the school turned AI off', async () => {
    const world = makeWorld();
    const s = await helperClass(world, { on: false });
    const school = await world.schools.findById(s.actor.schoolId);
    if (school === null) throw new Error('no school');
    await world.schools.save(setSchoolFeatures(school, { ai: false, studentFlags: true }));
    expect(
      await new SaveStudyHelperSettings(world).execute({
        ...s.base,
        enabled: true,
        dailyLimit: 5,
        timeZone: 'UTC',
      }),
    ).toEqual({ ok: false, error: { code: 'ai_off_for_school' } });
  });
});
