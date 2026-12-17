import { describe, expect, it } from 'vitest';
import { describeStandard, type JobId, type QuestionId, type SupportPlanEdits } from '@thp/domain';
import { aSubmission } from '@thp/testing';
import {
  ApproveSupportPlan,
  GetSupportPlanDraft,
  ListApprovals,
  ListSupportPlans,
  RequestSupportPlan,
  SaveQuestions,
  SetAssignmentStandards,
  SupportPlanHandler,
  supportPlanJobKind,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { advanceDays, makeWorld, type World } from './world.ts';

const nf = 'CCSS.Math.Content.4.NF.A.2';
const prompts = {
  q1: 'Which is greater: 3/8 or 3/5?',
  q2: 'Is 1/2 equal to 2/4?',
  q3: 'Is 5/12 more or less than 1/2?',
  q4: 'Order 2/3, 3/4 and 5/8.',
};
const timeZone = 'America/Puerto_Rico';

/**
 * A four-question quiz on one standard, confirmed per question: Ana 16 of 40 and Ben 22 of 40,
 * so both need targeted support; Cara has no grade. Ana's and Ben's names never reach the AI.
 */
async function groupedClass(world: World, email?: string) {
  const s = await gradedClass(world, email);
  const quiz = await s.assign('Fractions quiz', 'Pruebas cortas', 40, '2026-08-25');
  const base = { actor: s.actor, classId: s.cls.id, assignmentId: quiz.id };
  valueOf(await new SetAssignmentStandards(world).execute({ ...base, standards: [nf] }));
  valueOf(
    await new SaveQuestions(world).execute({
      ...base,
      questions: Object.entries(prompts).map(([id, prompt]) => ({
        id: id as QuestionId,
        type: 'short_answer' as const,
        prompt,
        modelAnswer: '3/5',
        points: 10,
        standards: [nf],
      })),
    }),
  );
  const confirmed = async (student: { id: (typeof s.ana)['id'] }, scores: number[]) => {
    const total = scores.reduce((sum, score) => sum + score, 0);
    await world.submissions.save({
      ...aSubmission({
        id: `sub-${student.id}` as ReturnType<typeof aSubmission>['id'],
        schoolId: s.actor.schoolId,
        assignmentId: quiz.id,
        studentId: student.id,
        maxPoints: 40,
        questionScores: Object.fromEntries(
          scores.map((score, i) => [
            `q${String(i + 1)}`,
            { score, feedback: null, source: 'auto' as const },
          ]),
        ),
      }),
      status: 'confirmed',
      finalScore: total,
      confirmedBy: s.actor.id,
    });
    return { studentId: student.id, status: 'graded' as const, score: total };
  };
  await s.grade(quiz.id, [
    await confirmed(s.ana, [0, 10, 2, 4]),
    await confirmed(s.ben, [2, 10, 6, 4]),
  ]);
  const group = { actor: s.actor, classId: s.cls.id, standard: nf, level: 'reteach' as const };
  return { ...s, quiz, group };
}

/** Runs the queued job the way the worker does. */
async function runJob(world: World) {
  const claimed = await world.jobs.claimNext([supportPlanJobKind]);
  if (claimed === null) throw new Error('no job');
  const result = await new SupportPlanHandler(world).handle(claimed);
  if (result.ok) await world.jobs.complete(claimed.id, result.value);
  return result;
}

const edits = (overrides: Partial<SupportPlanEdits> = {}): SupportPlanEdits => ({
  goal: 'Compare fractions with benchmarks',
  strategy: 'Fraction strips first.',
  activities: [{ text: 'Strips', minutes: 10 }],
  materials: ['worksheet', 'quiz'],
  check: 'A 5-question quiz',
  reviewDate: '2026-09-15',
  ...overrides,
});

describe('Support plans: the AI drafts a plan for a skill group', () => {
  it('sends the standard, the group’s size and range and its most-missed questions, never names', async () => {
    const world = makeWorld();
    const s = await groupedClass(world);

    const job = valueOf(await new RequestSupportPlan(world).execute(s.group));
    expect(job.kind).toBe(supportPlanJobKind);
    valueOf(await runJob(world));

    const [sent] = world.supportPlanWriter.requests;
    expect(sent).toEqual({
      standard: { code: nf, description: describeStandard(nf).description },
      level: 'reteach',
      students: 2,
      range: { low: 40, high: 55 },
      subject: null,
      grade: null,
      language: s.actor.language,
      // Most points lost first; q2, which nobody missed, is left out.
      missedQuestions: [prompts.q1, prompts.q3, prompts.q4],
    });
    for (const hidden of ['Ana', 'Zayas', 'Acosta', s.ana.id, s.ben.id, 'Ciencias', '3/5"']) {
      expect(JSON.stringify(sent)).not.toContain(hidden);
    }

    const draft = valueOf(
      await new GetSupportPlanDraft(world).execute({ actor: s.actor, jobId: job.id, timeZone }),
    );
    expect(draft).toMatchObject({
      cls: { id: s.cls.id },
      standard: { code: nf },
      level: 'reteach',
      students: 2,
      draft: { goal: `Master ${nf}`, reviewInDays: 10 },
      // Ten days from 1 September, in the teacher's time zone.
      reviewDate: '2026-09-11',
    });
  });

  it('refuses a group with nobody in it, before any cost', async () => {
    const world = makeWorld();
    const s = await groupedClass(world);

    expect(
      await new RequestSupportPlan(world).execute({ ...s.group, level: 'demonstrated' }),
    ).toEqual({ ok: false, error: { code: 'empty_group' } });
    expect(
      await new RequestSupportPlan(world).execute({ ...s.group, standard: 'NOT.A.CODE' }),
    ).toEqual({ ok: false, error: { code: 'empty_group' } });
    expect(await world.jobs.claimNext([supportPlanJobKind])).toBeNull();
  });

  it('needs AI access', async () => {
    const world = makeWorld();
    const s = await groupedClass(world);
    advanceDays(world, 8);

    expect((await new RequestSupportPlan(world).execute(s.group)).ok).toBe(false);
    expect(await world.jobs.claimNext([supportPlanJobKind])).toBeNull();
  });
});

describe('Support plans: the teacher edits and approves', () => {
  it('saves the edited plan with the group’s students, and logs the approval', async () => {
    const world = makeWorld();
    const s = await groupedClass(world);

    const plan = valueOf(
      await new ApproveSupportPlan(world).execute({ ...s.group, timeZone, edits: edits() }),
    );

    expect(plan).toMatchObject({
      classId: s.cls.id,
      teacherId: s.actor.id,
      standard: nf,
      level: 'reteach',
      students: [s.ana.id, s.ben.id],
      goal: 'Compare fractions with benchmarks',
      reviewDate: '2026-09-15',
      approvedAt: world.clock.now(),
    });
    expect(
      valueOf(await new ListSupportPlans(world).execute({ actor: s.actor, classId: s.cls.id })),
    ).toEqual([plan]);
    const approvals = valueOf(
      await new ListApprovals(world).execute({
        actor: s.actor,
        schoolId: s.actor.schoolId,
        filter: {},
      }),
    );
    expect(approvals.rows[0]?.event).toMatchObject({
      action: 'ai_support_plan_approved',
      targetId: plan.id,
      classId: s.cls.id,
      count: 2,
    });
    expect(approvals.rows[0]?.item).toEqual({ kind: 'title', text: nf });
  });

  it('refuses edits that break the plan’s rules, and saves nothing', async () => {
    const world = makeWorld();
    const s = await groupedClass(world);

    expect(
      await new ApproveSupportPlan(world).execute({
        ...s.group,
        timeZone,
        edits: edits({ goal: ' ' }),
      }),
    ).toEqual({ ok: false, error: { field: 'goal', code: 'required' } });
    expect(
      await new ApproveSupportPlan(world).execute({
        ...s.group,
        level: 'demonstrated',
        timeZone,
        edits: edits(),
      }),
    ).toEqual({ ok: false, error: { code: 'empty_group' } });
    expect(
      valueOf(await new ListSupportPlans(world).execute({ actor: s.actor, classId: s.cls.id })),
    ).toEqual([]);
  });
});

describe('Support plans: who can see and make them', () => {
  it('is for the class’s teacher or an admin; another school finds nothing', async () => {
    const world = makeWorld();
    const s = await groupedClass(world);
    const outsider = (await gradedClass(world, 'outsider@other.edu')).actor;
    const job = valueOf(await new RequestSupportPlan(world).execute(s.group));
    valueOf(await runJob(world));
    const approve = (actor: typeof s.actor) =>
      new ApproveSupportPlan(world).execute({ ...s.group, actor, timeZone, edits: edits() });
    const list = (actor: typeof s.actor) =>
      new ListSupportPlans(world).execute({ actor, classId: s.cls.id });

    const forbidden = { ok: false, error: { code: 'forbidden' } };
    const notFound = { ok: false, error: { code: 'not_found' } };
    expect(
      await new RequestSupportPlan(world).execute({ ...s.group, actor: colleagueOf(s.actor) }),
    ).toEqual(forbidden);
    expect(await approve(colleagueOf(s.actor))).toEqual(forbidden);
    expect(await list(colleagueOf(s.actor))).toEqual(forbidden);
    expect((await approve(colleagueOf(s.actor, 'school_admin'))).ok).toBe(true);
    expect(await new RequestSupportPlan(world).execute({ ...s.group, actor: outsider })).toEqual(
      notFound,
    );
    expect(await approve(outsider)).toEqual(notFound);
    expect(await list(outsider)).toEqual(notFound);
    // Only the teacher who asked opens the draft.
    for (const actor of [outsider, colleagueOf(s.actor, 'school_admin')]) {
      expect(
        await new GetSupportPlanDraft(world).execute({ actor, jobId: job.id, timeZone }),
      ).toEqual(notFound);
    }
    expect(
      await new GetSupportPlanDraft(world).execute({
        actor: s.actor,
        jobId: 'missing' as JobId,
        timeZone,
      }),
    ).toEqual(notFound);
  });
});
