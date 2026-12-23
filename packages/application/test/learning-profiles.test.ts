import { describe, expect, it } from 'vitest';
import type { QuestionId, StudentId } from '@thp/domain';
import {
  ApproveSupportPlan,
  GetLearningProfile,
  LinkFollowUpCheck,
  RecordSupportOutcome,
  SaveQuestions,
  SetAssignmentStandards,
  SetStudentSupports,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { edits, groupedClass, nf, timeZone } from './support-plan-class.ts';
import { makeWorld, type World } from './world.ts';

const oa = 'CCSS.Math.Content.4.OA.A.1';

/** Ana: 40% on fractions (in a support plan, then 90% on its check) and 90% on OA. */
async function profiledClass(world: World, email?: string) {
  const s = await groupedClass(world, email);
  const tagged = async (title: string, code: string, dueDate: string) => {
    const assignment = await s.assign(title, 'Pruebas cortas', 30, dueDate);
    const base = { actor: s.actor, classId: s.cls.id, assignmentId: assignment.id };
    valueOf(await new SetAssignmentStandards(world).execute({ ...base, standards: [code] }));
    valueOf(
      await new SaveQuestions(world).execute({
        ...base,
        questions: [1, 2, 3].map((n) => ({
          id: `${title}-q${String(n)}` as QuestionId,
          type: 'short_answer' as const,
          prompt: `Question ${String(n)}`,
          modelAnswer: 'x',
          points: 10,
          standards: [code],
        })),
      }),
    );
    return assignment;
  };
  const multiply = await tagged('Multiplying', oa, '2026-08-20');
  await s.grade(multiply.id, [{ studentId: s.ana.id, status: 'graded', score: 27 }]);
  const plan = valueOf(
    await new ApproveSupportPlan(world).execute({ ...s.group, timeZone, edits: edits() }),
  );
  const check = await tagged('Fractions check', nf, '2026-09-10');
  await s.grade(check.id, [{ studentId: s.ana.id, status: 'graded', score: 27 }]);
  const ids = { actor: s.actor, classId: s.cls.id };
  valueOf(
    await new LinkFollowUpCheck(world).execute({ ...ids, planId: plan.id, assignmentId: check.id }),
  );
  valueOf(
    await new RecordSupportOutcome(world).execute({
      ...ids,
      planId: plan.id,
      outcome: 'worked',
      note: '',
    }),
  );
  return { ...s, plan, check, multiply, ids: { ...ids, studentId: s.ana.id } };
}

describe('A student’s learning profile', () => {
  it('shows strengths, what they are working on, growth and support history', async () => {
    const world = makeWorld();
    const s = await profiledClass(world);

    const view = valueOf(await new GetLearningProfile(world).execute(s.ids));

    expect(view.student.id).toBe(s.ana.id);
    expect(view.profile.strengths.map((k) => k.standard.code)).toEqual([oa]);
    expect(view.profile.workingOn.map((k) => k.standard.code)).toEqual([nf]);
    // 16 of 40 and 27 of 30: 61% over both, still needs reteaching, but the line shows the climb.
    expect(view.skills.map((k) => [k.standard.code, k.level, k.percent])).toEqual([
      [nf, 'reteach', 61],
      [oa, 'demonstrated', 90],
    ]);
    expect(view.growth[nf]).toEqual([
      { assignmentId: s.quiz.id, title: 'Fractions quiz', dueDate: '2026-08-25', percent: 40 },
      { assignmentId: s.check.id, title: 'Fractions check', dueDate: '2026-09-10', percent: 90 },
    ]);
    expect(view.plans).toEqual([
      {
        id: s.plan.id,
        standard: nf,
        level: 'reteach',
        approvedAt: s.plan.approvedAt,
        before: 40,
        after: 90,
        outcome: 'worked',
      },
    ]);
    expect(view.supports).toEqual({
      id: s.ana.id,
      schoolId: s.actor.schoolId,
      supports: [],
      interests: [],
      shared: [],
      updatedAt: null,
    });
  });

  it('keeps the supports and interests the teacher sets, and logs the change without them', async () => {
    const world = makeWorld();
    const s = await profiledClass(world);

    const saved = valueOf(
      await new SetStudentSupports(world).execute({
        ...s.ids,
        supports: ['visuals', 'extra_time'],
        interests: ['Baseball', ' drawing '],
      }),
    );

    expect(saved).toEqual({
      id: s.ana.id,
      schoolId: s.actor.schoolId,
      supports: ['extra_time', 'visuals'],
      interests: ['Baseball', 'drawing'],
      shared: [],
      updatedAt: world.clock.now(),
    });
    expect(valueOf(await new GetLearningProfile(world).execute(s.ids)).supports).toEqual(saved);
    const logged = (await world.auditLog.listForSchool(s.actor.schoolId, 50)).find(
      (event) => event.action === 'student_supports_updated',
    );
    expect(logged).toMatchObject({
      action: 'student_supports_updated',
      targetId: s.ana.id,
      classId: s.cls.id,
      count: null,
    });
    expect(JSON.stringify(logged)).not.toContain('Baseball');
    expect(
      await new SetStudentSupports(world).execute({
        ...s.ids,
        supports: ['mind_reading'],
        interests: [],
      }),
    ).toEqual({ ok: false, error: { field: 'supports', code: 'invalid_format' } });
  });

  it('is for the class’s teacher or an admin; another school or class finds nothing', async () => {
    const world = makeWorld();
    const s = await profiledClass(world);
    const outsider = (await gradedClass(world, 'outsider@other.edu')).actor;
    const get = (actor: typeof s.actor) =>
      new GetLearningProfile(world).execute({ ...s.ids, actor });
    const set = (actor: typeof s.actor) =>
      new SetStudentSupports(world).execute({ ...s.ids, actor, supports: [], interests: [] });

    expect(await get(colleagueOf(s.actor))).toEqual({ ok: false, error: { code: 'forbidden' } });
    expect(await set(colleagueOf(s.actor))).toEqual({ ok: false, error: { code: 'forbidden' } });
    expect(await get(outsider)).toEqual({ ok: false, error: { code: 'not_found' } });
    expect(await set(outsider)).toEqual({ ok: false, error: { code: 'not_found' } });
    expect((await get(colleagueOf(s.actor, 'school_admin'))).ok).toBe(true);
    const other = await gradedClass(world, 'other@school.edu');
    expect(
      await new GetLearningProfile(world).execute({
        actor: other.actor,
        classId: other.cls.id,
        studentId: s.ana.id,
      }),
    ).toEqual({ ok: false, error: { code: 'not_found' } });
    expect(
      await new GetLearningProfile(world).execute({
        ...s.ids,
        studentId: 'missing' as StudentId,
      }),
    ).toEqual({ ok: false, error: { code: 'not_found' } });
  });
});
