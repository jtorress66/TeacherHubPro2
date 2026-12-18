import type { ClassId, LocalDate, SupportPlanId, User } from '@thp/domain';
import { aSupportPlan } from '@thp/testing';
import { describe, expect, it } from 'vitest';
import {
  AddStandardCategories,
  AddStudent,
  CreateAssignment,
  CreateClass,
  GetSchoolLearning,
  SaveGrades,
  SetAssignmentStandards,
  recordApproval,
} from '../src/index.ts';
import { colleagueOf, standardNames, valueOf } from './classroom.ts';
import { makeWorld, signedUp, type World } from './world.ts';

const standard = 'CCSS.Math.Content.4.NF.A.1';
const timeZone = 'America/Puerto_Rico';
const all = { grade: '', subject: '', classId: '' };

/**
 * A class whose students take three 10-point tests on one standard: two in July, one on
 * August 25. Each row is a student's three scores.
 */
async function classWith(
  world: World,
  actor: User,
  details: { name: string; grade: string; subject: string },
  scores: readonly (readonly [number, number, number])[],
) {
  const cls = valueOf(await new CreateClass(world).execute({ actor, details }));
  const students = [];
  for (const [i] of scores.entries()) {
    students.push(
      valueOf(
        await new AddStudent(world).execute({
          actor,
          classId: cls.id,
          details: { firstName: `Student${String(i)}`, lastName: 'Test' },
        }),
      ),
    );
  }
  const categories = valueOf(
    await new AddStandardCategories(world).execute({
      actor,
      classId: cls.id,
      names: standardNames,
    }),
  );
  const categoryId = categories[0]?.id;
  if (categoryId === undefined) throw new Error('no category');
  for (const [t, dueDate] of ['2026-07-01', '2026-07-15', '2026-08-25'].entries()) {
    const test = valueOf(
      await new CreateAssignment(world).execute({
        actor,
        classId: cls.id,
        details: { title: `Test ${String(t)}`, categoryId, points: 10, dueDate },
      }),
    );
    valueOf(
      await new SetAssignmentStandards(world).execute({
        actor,
        classId: cls.id,
        assignmentId: test.id,
        standards: [standard],
      }),
    );
    valueOf(
      await new SaveGrades(world).execute({
        actor,
        classId: cls.id,
        assignmentId: test.id,
        rows: students.map((s, i) => ({
          studentId: s.id,
          status: 'graded' as const,
          score: scores[i]?.[t] ?? 0,
        })),
      }),
    );
  }
  return { cls, students };
}

/**
 * Math 4 (six students): four steady at 90%, two who were at 70% and scored 10 in August.
 * Art 5 (three students), too small to show.
 */
async function school(world = makeWorld()) {
  const { user: actor } = await signedUp(world);
  const math = await classWith(world, actor, { name: 'Math 4', grade: '4', subject: 'Math' }, [
    [9, 9, 9],
    [9, 9, 9],
    [9, 9, 9],
    [9, 9, 9],
    [7, 7, 10],
    [7, 7, 10],
  ]);
  const art = await classWith(world, actor, { name: 'Art 5', grade: '5', subject: 'Art' }, [
    [2, 2, 2],
    [9, 9, 9],
    [9, 9, 9],
  ]);
  return { world, actor, math, art };
}

const run = (
  world: World,
  actor: User,
  extra: Partial<{ since: string; filter: typeof all }> = {},
) =>
  new GetSchoolLearning(world).execute({
    actor,
    timeZone,
    since: extra.since ?? null,
    filter: extra.filter ?? all,
  });

describe('GetSchoolLearning', () => {
  it('shows each class in name order with its teacher, hiding classes under five students', async () => {
    const { world, actor, math, art } = await school();

    const view = valueOf(await run(world, actor));

    expect(view.today).toBe('2026-09-01');
    expect(view.since).toBe('2026-08-02');
    expect(view.classes.map((c) => [c.cls.name, c.teacher])).toEqual([
      ['Art 5', actor.name],
      ['Math 4', actor.name],
    ]);
    const [row] = view.skills;
    expect(row?.standard.code).toBe(standard);
    expect(row?.classes).toEqual([
      { classId: art.cls.id, counts: null },
      {
        classId: math.cls.id,
        counts: { reteach: 0, practice: 0, demonstrated: 6, not_enough: 0 },
      },
    ]);
    // Only Math 4 counts: Art 5 is too small, and its struggling student stays hidden.
    expect(row?.counts).toEqual({ reteach: 0, practice: 0, demonstrated: 6, not_enough: 0 });
    expect(view.classes.find((c) => c.cls.id === art.cls.id)?.needs).toEqual({
      levelled: 3,
      groups: null,
    });
    expect(view.totals).toEqual({ students: 9, results: 6, demonstrated: 100 });
    expect(view.options).toEqual({
      grades: ['4', '5'],
      subjects: ['Art', 'Math'],
      classes: [
        { id: art.cls.id, name: 'Art 5' },
        { id: math.cls.id, name: 'Math 4' },
      ],
    });
  });

  it('compares levels now with the day chosen, from the work due by then', async () => {
    const { world, actor } = await school();

    const [row] = valueOf(await run(world, actor)).skills;

    // On August 2 two students were at 70%: 4 of 6 demonstrated. Now all 6.
    expect(row?.demonstratedThen).toBe(67);
    expect(row?.demonstrated).toBe(100);
    expect(row?.change).toBe(33);
    const picked = valueOf(await run(world, actor, { since: '2026-06-30' })).skills[0];
    expect(picked?.demonstratedThen).toBeNull();
  });

  it('falls back to 30 days ago for a day that is not valid, in the future or over a year back', async () => {
    const { world, actor } = await school();
    for (const since of ['not-a-day', '2026-09-05', '2025-01-01']) {
      expect(valueOf(await run(world, actor, { since })).since).toBe('2026-08-02');
    }
  });

  it('counts only the classes chosen by grade, subject or class', async () => {
    const { world, actor, math } = await school();
    const byGrade = valueOf(await run(world, actor, { filter: { ...all, grade: '4' } }));
    expect(byGrade.classes.map((c) => c.cls.id)).toEqual([math.cls.id]);
    const bySubject = valueOf(await run(world, actor, { filter: { ...all, subject: 'Art' } }));
    expect(bySubject.classes.map((c) => c.cls.name)).toEqual(['Art 5']);
    const byClass = valueOf(await run(world, actor, { filter: { ...all, classId: math.cls.id } }));
    expect(byClass.classes).toHaveLength(1);
    // The choices always list the whole school.
    expect(byClass.options.classes).toHaveLength(2);
  });

  it('reports support plans since the day chosen and the time approved AI work saved', async () => {
    const { world, actor, math } = await school();
    const plan = (id: string, approvedAt: Date, outcome: 'worked' | null) =>
      world.supportPlans.save({
        ...aSupportPlan({
          id: id as SupportPlanId,
          schoolId: actor.schoolId,
          classId: math.cls.id,
          teacherId: actor.id,
          standard,
          students: math.students.slice(4).map((s) => s.id),
          approvedAt,
        }),
        reviewDate: '2026-08-20' as LocalDate,
        outcome,
      });
    await plan('plan-new', new Date('2026-08-10T15:00:00Z'), 'worked');
    await plan('plan-old', new Date('2026-06-10T15:00:00Z'), null);
    await recordApproval(world, {
      actor,
      action: 'ai_support_plan_approved',
      schoolId: actor.schoolId,
      targetId: 'plan-new',
      classId: math.cls.id,
    });

    const view = valueOf(await run(world, actor));

    expect(view.impact).toMatchObject({
      approved: 1,
      checked: 0,
      outcomes: { worked: 1, partly: 0, not_worked: 0 },
    });
    // The old plan is past its review date with no outcome.
    expect(view.classes.find((c) => c.cls.id === math.cls.id)?.plansWaiting).toBe(1);
    expect(view.timeSaved.minutes).toBe(20);
  });

  it('is only for the school’s admins and owner', async () => {
    const { world, actor } = await school();
    expect(await run(world, colleagueOf(actor))).toEqual({
      ok: false,
      error: { code: 'forbidden' },
    });
  });

  it('never shows another school’s classes', async () => {
    const { world, actor } = await school();
    const other = (await signedUp(world, 'other@school.edu')).user;
    await classWith(world, other, { name: 'Elsewhere', grade: '4', subject: 'Math' }, [[1, 1, 1]]);

    const view = valueOf(await run(world, actor));
    expect(view.classes.map((c) => c.cls.name)).not.toContain('Elsewhere');
    expect(view.options.classes.map((c) => c.id)).not.toContain('Elsewhere' as ClassId);
    const theirs = valueOf(await run(world, other));
    expect(theirs.classes.map((c) => c.cls.name)).toEqual(['Elsewhere']);
  });
});
