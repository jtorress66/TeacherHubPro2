import { describe, expect, it } from 'vitest';
import type { AssignmentId, SupportPlanId } from '@thp/domain';
import {
  ApproveSupportPlan,
  GetTimeSaved,
  LinkFollowUpCheck,
  ListSupportPlans,
  RecordSupportOutcome,
  SetAssignmentStandards,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { edits, groupedClass, nf, timeZone } from './support-plan-class.ts';
import { advanceDays, makeWorld, type World } from './world.ts';

/** Ana (40%) and Ben (55%) get a plan; a 10-point check on the standard: Ana 9, Ben 6. */
async function planWithCheck(world: World, email?: string) {
  const s = await groupedClass(world, email);
  const plan = valueOf(
    await new ApproveSupportPlan(world).execute({ ...s.group, timeZone, edits: edits() }),
  );
  const check = await s.assign('Fractions check', 'Pruebas cortas', 10, '2026-09-10');
  valueOf(
    await new SetAssignmentStandards(world).execute({
      actor: s.actor,
      classId: s.cls.id,
      assignmentId: check.id,
      standards: [nf],
    }),
  );
  await s.grade(check.id, [
    { studentId: s.ana.id, status: 'graded', score: 9 },
    { studentId: s.ben.id, status: 'graded', score: 6 },
  ]);
  const ids = { actor: s.actor, classId: s.cls.id, planId: plan.id };
  return { ...s, plan, check, ids };
}

const views = (world: World, s: Awaited<ReturnType<typeof planWithCheck>>) =>
  new ListSupportPlans(world).execute({ actor: s.actor, classId: s.cls.id, timeZone });

describe('Did it work? A plan’s follow-up check', () => {
  it('keeps each student’s score from when the plan was approved', async () => {
    const world = makeWorld();
    const s = await planWithCheck(world);

    expect(s.plan.baseline).toEqual({ [s.ana.id]: 40, [s.ben.id]: 55 });
  });

  it('shows before and after once the teacher links the check, from confirmed grades only', async () => {
    const world = makeWorld();
    const s = await planWithCheck(world);

    const [unlinked] = valueOf(await views(world, s));
    expect(unlinked).toMatchObject({ followUp: null, results: null, reviewDue: false });
    // The class's assignments on the standard, newest first.
    expect(unlinked?.choices).toEqual([
      { id: s.check.id, title: 'Fractions check' },
      { id: s.quiz.id, title: 'Fractions quiz' },
    ]);

    valueOf(await new LinkFollowUpCheck(world).execute({ ...s.ids, assignmentId: s.check.id }));
    const [linked] = valueOf(await views(world, s));
    expect(linked?.followUp).toEqual({ id: s.check.id, title: 'Fractions check' });
    expect(linked?.names).toEqual({ [s.ana.id]: 'Ana Zayas', [s.ben.id]: 'Ben Acosta' });
    expect(linked?.results).toEqual({
      rows: [
        {
          studentId: s.ana.id,
          before: 40,
          after: 90,
          change: 50,
          beforeLevel: 'reteach',
          afterLevel: 'demonstrated',
        },
        {
          studentId: s.ben.id,
          before: 55,
          after: 60,
          change: 5,
          beforeLevel: 'reteach',
          afterLevel: 'reteach',
        },
      ],
      withResult: 2,
      movedUp: 1,
      averageChange: 28,
    });

    valueOf(await new LinkFollowUpCheck(world).execute({ ...s.ids, assignmentId: null }));
    expect(valueOf(await views(world, s))[0]?.followUp).toBeNull();
  });

  it('links only an assignment of the same class that tests the plan’s standard', async () => {
    const world = makeWorld();
    const s = await planWithCheck(world);
    const untagged = await s.assign('Spelling', 'Pruebas cortas', 10);
    const other = await gradedClass(world, 'other@school.edu');
    const elsewhere = await other.assign('Other check', 'Pruebas cortas', 10);

    for (const assignmentId of [untagged.id, elsewhere.id, 'missing' as AssignmentId]) {
      expect(await new LinkFollowUpCheck(world).execute({ ...s.ids, assignmentId })).toEqual({
        ok: false,
        error: { code: 'not_found' },
      });
    }
  });

  it('is due for review from its review date until the teacher records the outcome', async () => {
    const world = makeWorld();
    const s = await planWithCheck(world);
    advanceDays(world, 14);
    expect(valueOf(await views(world, s))[0]?.reviewDue).toBe(true);

    const plan = valueOf(
      await new RecordSupportOutcome(world).execute({
        ...s.ids,
        outcome: 'partly',
        note: 'Ana moved up; Ben needs another round.',
      }),
    );

    expect(plan).toMatchObject({
      outcome: 'partly',
      outcomeNote: 'Ana moved up; Ben needs another round.',
      outcomeAt: world.clock.now(),
    });
    expect(valueOf(await views(world, s))[0]?.reviewDue).toBe(false);
    const [logged] = await world.auditLog.listForSchool(s.actor.schoolId, 1);
    expect(logged).toMatchObject({
      action: 'support_plan_outcome_recorded',
      targetId: s.plan.id,
      classId: s.cls.id,
    });
    expect(
      await new RecordSupportOutcome(world).execute({ ...s.ids, outcome: 'maybe', note: '' }),
    ).toEqual({ ok: false, error: { field: 'outcome', code: 'required' } });
  });

  it('is for the class’s teacher or an admin; another school finds nothing', async () => {
    const world = makeWorld();
    const s = await planWithCheck(world);
    const outsider = (await gradedClass(world, 'outsider@other.edu')).actor;
    const link = (actor: typeof s.actor) =>
      new LinkFollowUpCheck(world).execute({ ...s.ids, actor, assignmentId: s.check.id });
    const record = (actor: typeof s.actor) =>
      new RecordSupportOutcome(world).execute({ ...s.ids, actor, outcome: 'worked', note: '' });

    const forbidden = { ok: false, error: { code: 'forbidden' } };
    const notFound = { ok: false, error: { code: 'not_found' } };
    expect(await link(colleagueOf(s.actor))).toEqual(forbidden);
    expect(await record(colleagueOf(s.actor))).toEqual(forbidden);
    expect(await link(outsider)).toEqual(notFound);
    expect(await record(outsider)).toEqual(notFound);
    expect((await link(colleagueOf(s.actor, 'school_admin'))).ok).toBe(true);
    // A plan id from another class is not found through this one.
    const other = await gradedClass(world, 'other@school.edu');
    expect(
      await new RecordSupportOutcome(world).execute({
        actor: other.actor,
        classId: other.cls.id,
        planId: s.plan.id,
        outcome: 'worked',
        note: '',
      }),
    ).toEqual(notFound);
    expect(
      await new RecordSupportOutcome(world).execute({
        ...s.ids,
        planId: 'missing' as SupportPlanId,
        outcome: 'worked',
        note: '',
      }),
    ).toEqual(notFound);
  });
});

describe('Time saved this week', () => {
  it('counts the teacher’s own AI approvals this week, at the stated minutes each', async () => {
    const world = makeWorld();
    const s = await planWithCheck(world);
    // A colleague's approval is theirs, not this teacher's.
    valueOf(
      await new ApproveSupportPlan(world).execute({
        ...s.group,
        actor: colleagueOf(s.actor, 'school_admin'),
        timeZone,
        edits: edits(),
      }),
    );

    expect(valueOf(await new GetTimeSaved(world).execute({ actor: s.actor, timeZone }))).toEqual({
      weekStart: '2026-08-31',
      minutes: 20,
      items: [{ action: 'ai_support_plan_approved', units: 1, minutesEach: 20, minutes: 20 }],
    });

    advanceDays(world, 7);
    expect(valueOf(await new GetTimeSaved(world).execute({ actor: s.actor, timeZone }))).toEqual({
      weekStart: '2026-09-07',
      minutes: 0,
      items: [],
    });
  });
});
