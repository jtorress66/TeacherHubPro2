import { describe, expect, it } from 'vitest';
import { describeStandard, type JobId } from '@thp/domain';
import {
  ApproveSupportPlan,
  GetSupportPlanDraft,
  ListApprovals,
  ListSupportPlans,
  RequestSupportPlan,
  SetStudentSupports,
  SupportPlanHandler,
  supportPlanJobKind,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { edits, groupedClass, nf, prompts, timeZone } from './support-plan-class.ts';
import { advanceDays, makeWorld, type World } from './world.ts';

/** Runs the queued job the way the worker does. */
async function runJob(world: World) {
  const claimed = await world.jobs.claimNext([supportPlanJobKind]);
  if (claimed === null) throw new Error('no job');
  const result = await new SupportPlanHandler(world).handle(claimed);
  if (result.ok) await world.jobs.complete(claimed.id, result.value);
  return result;
}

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
      supportAreas: [],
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
    const listed = valueOf(
      await new ListSupportPlans(world).execute({ actor: s.actor, classId: s.cls.id, timeZone }),
    );
    expect(listed.map((view) => view.plan)).toEqual([plan]);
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
      valueOf(
        await new ListSupportPlans(world).execute({ actor: s.actor, classId: s.cls.id, timeZone }),
      ),
    ).toEqual([]);
  });
});

describe('Support plans: supports for the skill', () => {
  /** The group, with Ana already using a number line and read-aloud. */
  async function supported(world: World) {
    const s = await groupedClass(world);
    valueOf(
      await new SetStudentSupports(world).execute({
        actor: s.actor,
        classId: s.cls.id,
        studentId: s.ana.id,
        supports: ['number_line', 'read_aloud', 'seating'],
        interests: ['Baseball'],
      }),
    );
    const supportsOf = async (id: typeof s.ana.id) =>
      (await world.studentProfiles.findById(s.actor.schoolId, id))?.supports ?? [];
    return { ...s, supportsOf };
  }

  it('tells the AI only the areas the group has supports in, never which or whose', async () => {
    const world = makeWorld();
    const s = await supported(world);
    valueOf(await new RequestSupportPlan(world).execute(s.group));
    valueOf(await runJob(world));
    const [sent] = world.supportPlanWriter.requests;
    // Classroom arrangements are left out: a plan's wording cannot change them.
    expect(sent?.supportAreas).toEqual(['reading', 'math']);
    for (const hidden of ['number_line', 'read_aloud', 'seating', 'Baseball', s.ana.id]) {
      expect(JSON.stringify(sent)).not.toContain(hidden);
    }
  });

  it('shows the teacher the group’s students and who already has each support', async () => {
    const world = makeWorld();
    const s = await supported(world);
    const job = valueOf(await new RequestSupportPlan(world).execute(s.group));
    valueOf(await runJob(world));
    const view = valueOf(
      await new GetSupportPlanDraft(world).execute({ actor: s.actor, jobId: job.id, timeZone }),
    );
    expect(view.draft.supports.map((row) => row.support)).toEqual(['number_line', 'visuals']);
    expect(view.members).toEqual([
      { id: s.ana.id, name: 'Ana Zayas', supports: ['read_aloud', 'seating', 'number_line'] },
      { id: s.ben.id, name: 'Ben Acosta', supports: [] },
    ]);
  });

  it('opens a draft written before plans had supports', async () => {
    const world = makeWorld();
    const s = await groupedClass(world);
    const job = valueOf(await new RequestSupportPlan(world).execute(s.group));
    const claimed = await world.jobs.claimNext([supportPlanJobKind]);
    if (claimed === null) throw new Error('no job');
    const result = valueOf(await new SupportPlanHandler(world).handle(claimed));
    const draft = Object.fromEntries(
      Object.entries(result.draft).filter(([part]) => part !== 'supports'),
    );
    await world.jobs.complete(claimed.id, { ...result, draft });
    const view = valueOf(
      await new GetSupportPlanDraft(world).execute({ actor: s.actor, jobId: job.id, timeZone }),
    );
    expect(view.draft.supports).toEqual([]);
  });

  it('turns a support on only for the students ticked, keeping what they had', async () => {
    const world = makeWorld();
    const s = await supported(world);
    const plan = valueOf(
      await new ApproveSupportPlan(world).execute({
        ...s.group,
        timeZone,
        edits: edits({
          supports: [
            { support: 'visuals', students: [s.ana.id] },
            { support: 'number_line', students: [s.ana.id, s.ben.id] },
          ],
        }),
      }),
    );
    // Ana already had the number line, so the plan records only what it turned on.
    expect(plan.supports).toEqual([
      { support: 'visuals', students: [s.ana.id] },
      { support: 'number_line', students: [s.ben.id] },
    ]);
    expect([...(await s.supportsOf(s.ana.id))].sort()).toEqual([
      'number_line',
      'read_aloud',
      'seating',
      'visuals',
    ]);
    expect(await s.supportsOf(s.ben.id)).toEqual(['number_line']);
    expect((await world.studentProfiles.findById(s.actor.schoolId, s.ana.id))?.interests).toEqual([
      'Baseball',
    ]);
  });

  it('changes no student when nobody is ticked, or when the plan is refused', async () => {
    const world = makeWorld();
    const s = await supported(world);
    const approve = (changes: Parameters<typeof edits>[0]) =>
      new ApproveSupportPlan(world).execute({ ...s.group, timeZone, edits: edits(changes) });
    expect(valueOf(await approve({})).supports).toEqual([]);
    const ticked = [{ support: 'visuals', students: [s.ben.id] }];
    expect((await approve({ goal: ' ', supports: ticked })).ok).toBe(false);
    expect(await approve({ supports: [{ support: 'visuals', students: [s.cara.id] }] })).toEqual({
      ok: false,
      error: { field: 'supports', code: 'not_allowed' },
    });
    expect(await s.supportsOf(s.ben.id)).toEqual([]);
    expect(await s.supportsOf(s.cara.id)).toEqual([]);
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
      new ListSupportPlans(world).execute({ actor, classId: s.cls.id, timeZone });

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
