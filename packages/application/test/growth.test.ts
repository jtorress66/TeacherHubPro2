import { describe, expect, it } from 'vitest';
import {
  type LessonPlanId,
  type MaterialReviewId,
  type ReflectionId,
  type User,
} from '@thp/domain';
import { FakeMaterialReviewer, FakeReflectionCoach, aLessonPlan, aUser } from '@thp/testing';
import {
  CreateGoal,
  DeleteGoal,
  DeleteMaterialReview,
  DeleteReflection,
  GetGrowthUsage,
  JobHandlerRegistry,
  ListGrowth,
  MaterialReviewHandler,
  ReflectionCoachHandler,
  RequestMaterialReview,
  RetryCoaching,
  RunNextJob,
  SaveGrades,
  SetAssignmentStandards,
  SetGoalStatus,
  SetIdea,
  WriteReflection,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, signedUp, signedUpUnconfirmed, type World } from './world.ts';

const notFound = { ok: false, error: { code: 'not_found' } };
const standard = 'CCSS.Math.Content.4.NF.A.1';

async function runJobs(
  world: World,
  coach: FakeReflectionCoach = world.reflectionCoach,
  reviewer: FakeMaterialReviewer = world.materialReviewer,
) {
  const run = new RunNextJob({
    jobs: world.jobs,
    handlers: new JobHandlerRegistry([
      new ReflectionCoachHandler({ ...world, reflectionCoach: coach }),
      new MaterialReviewHandler({ ...world, materialReviewer: reviewer }),
    ]),
  });
  while ((await run.execute()) !== 'idle');
}

const goalInput = { title: 'Ask better questions', focus: 'questioning', targetDate: '' };
const answers = {
  wentWell: 'Ana Zayas explained halves to the class.',
  didnt: 'ben and Acosta, Ben talked through the group work.',
  tryNext: 'Shorter group tasks with a timer.',
};
const overview = async (world: World, actor: User) =>
  valueOf(await new ListGrowth(world).execute({ actor }));

/** The teacher's own lesson plan, in their class, on one standard, naming a student. */
async function planOf(world: World, actor: User, classId: string | null, id = 'plan-1') {
  const plan = aLessonPlan({
    id: id as LessonPlanId,
    schoolId: actor.schoolId,
    teacherId: actor.id,
    title: 'Fractions week',
    classId: classId as never,
    body: {
      kind: 'conversational_english',
      lessonDate: '2026-09-08',
      subject: 'Math',
      topic: 'Equivalent fractions',
      learningObjectives: `Students explain ${standard} with strips.`,
      materials: 'Fraction strips',
      hook: 'Cara Morales shares a pizza',
      learningGoal: null,
      closure: null,
      notes: null,
    } as never,
  });
  await world.lessonPlans.save(plan);
  return plan;
}

describe('Growth coach: goals', () => {
  it('keeps up to three active goals for their owner, who can mark and delete them', async () => {
    const world = makeWorld();
    const { user: actor } = await signedUp(world);
    const goal = valueOf(await new CreateGoal(world).execute({ actor, input: goalInput }));
    expect(goal).toMatchObject({ ownerId: actor.id, status: 'active', focus: 'questioning' });
    expect(
      await new CreateGoal(world).execute({ actor, input: { ...goalInput, focus: 'grading' } }),
    ).toMatchObject({ ok: false, error: { field: 'focus' } });
    valueOf(await new CreateGoal(world).execute({ actor, input: goalInput }));
    valueOf(await new CreateGoal(world).execute({ actor, input: goalInput }));
    expect(await new CreateGoal(world).execute({ actor, input: goalInput })).toMatchObject({
      ok: false,
      error: { field: 'goals', code: 'too_large' },
    });

    const done = valueOf(
      await new SetGoalStatus(world).execute({ actor, goalId: goal.id, status: 'achieved' }),
    );
    expect(done.status).toBe('achieved');
    valueOf(await new CreateGoal(world).execute({ actor, input: goalInput }));
    expect((await overview(world, actor)).goals.map((g) => g.status)).toEqual([
      'active',
      'active',
      'active',
      'achieved',
    ]);
    valueOf(await new DeleteGoal(world).execute({ actor, goalId: goal.id }));
    expect((await overview(world, actor)).goals).toHaveLength(3);
  });

  it('hides goals from colleagues, school admins and other schools', async () => {
    const world = makeWorld();
    const { user: actor } = await signedUp(world);
    const goal = valueOf(await new CreateGoal(world).execute({ actor, input: goalInput }));
    const { user: stranger } = await signedUp(world, 'other@school.edu');
    for (const other of [
      colleagueOf(actor),
      colleagueOf(actor, 'school_admin'),
      { ...stranger, id: actor.id, schoolId: stranger.schoolId },
    ]) {
      expect((await overview(world, other)).goals).toEqual([]);
      expect(
        await new SetGoalStatus(world).execute({
          actor: other,
          goalId: goal.id,
          status: 'set_aside',
        }),
      ).toEqual(notFound);
      expect(await new DeleteGoal(world).execute({ actor: other, goalId: goal.id })).toEqual(
        notFound,
      );
    }
    expect(await world.growthGoals.findById(actor.schoolId, goal.id)).toEqual(goal);
  });

  it('suggests goals from the teacher’s own class results, with no AI', async () => {
    const world = makeWorld();
    const s = await gradedClass(world);
    for (const title of ['Quiz 1', 'Quiz 2']) {
      const quiz = await s.assign(title, 'Pruebas cortas', 10);
      valueOf(
        await new SetAssignmentStandards(world).execute({
          actor: s.actor,
          classId: s.cls.id,
          assignmentId: quiz.id,
          standards: [standard],
        }),
      );
      valueOf(
        await new SaveGrades(world).execute({
          actor: s.actor,
          classId: s.cls.id,
          assignmentId: quiz.id,
          rows: [
            { studentId: s.ana.id, status: 'graded', score: 2 },
            { studentId: s.ben.id, status: 'graded', score: 3 },
            { studentId: s.cara.id, status: 'graded', score: 10 },
          ],
        }),
      );
    }
    const { suggestions } = await overview(world, s.actor);
    expect(suggestions).toEqual([
      expect.objectContaining({
        kind: 'reteach',
        focus: 'differentiation',
        classId: s.cls.id,
        className: s.cls.name,
        needing: 2,
        of: 3,
      }),
    ]);
    expect((await overview(world, colleagueOf(s.actor))).suggestions).toEqual([]);
  });
});

describe('Growth coach: reflections', () => {
  it('takes students’ names out before the coach reads the reflection', async () => {
    const world = makeWorld();
    const s = await gradedClass(world);
    await world.lessonPlans.save(
      aLessonPlan({
        id: 'plan-1' as LessonPlanId,
        schoolId: s.actor.schoolId,
        teacherId: s.actor.id,
        classId: s.cls.id,
        body: { kind: 'weekly', weeks: [{ weekStart: '2026-09-07', standards: [standard] }] },
      }),
    );
    const written = valueOf(
      await new WriteReflection(world).execute({
        actor: s.actor,
        answers,
        lessonPlanId: 'plan-1',
        goalId: '',
      }),
    );
    expect(written.reflection.answers.wentWell).toBe(answers.wentWell);
    await runJobs(world);

    expect(world.reflectionCoach.requests).toEqual([
      {
        answers: {
          wentWell: '[student] explained halves to the class.',
          didnt: '[student] and [student] talked through the group work.',
          tryNext: 'Shorter group tasks with a timer.',
        },
        focus: null,
        lesson: {
          subject: s.cls.subject,
          grade: s.cls.grade,
          standards: [{ code: standard, description: expect.any(String) as string }],
        },
        language: s.actor.language,
      },
    ]);
    const sent = JSON.stringify(world.reflectionCoach.requests);
    for (const name of ['Ana', 'Zayas', 'Ben', 'ben', 'Acosta']) expect(sent).not.toContain(name);
    const [reflection] = (await overview(world, s.actor)).reflections;
    expect(reflection).toMatchObject({
      coachingStatus: 'ready',
      ideas: ['none', 'none'],
      lessonPlanId: 'plan-1',
    });
  });

  it('sends the linked goal’s focus, and saves ideas to the Try next list', async () => {
    const world = makeWorld();
    const { user: actor } = await signedUp(world);
    const goal = valueOf(await new CreateGoal(world).execute({ actor, input: goalInput }));
    const reflection = valueOf(
      await new WriteReflection(world).execute({
        actor,
        answers,
        lessonPlanId: '',
        goalId: goal.id,
      }),
    );
    await runJobs(world);
    expect(world.reflectionCoach.requests[0]).toMatchObject({ focus: 'questioning', lesson: null });

    const ref = { actor, reflectionId: reflection.reflection.id };
    valueOf(await new SetIdea(world).execute({ ...ref, index: 1, state: 'saved' }));
    valueOf(await new SetIdea(world).execute({ ...ref, index: 0, state: 'done' }));
    expect(await new SetIdea(world).execute({ ...ref, index: 5, state: 'saved' })).toMatchObject({
      ok: false,
      error: { field: 'idea' },
    });
    const { tryNext } = await overview(world, actor);
    expect(tryNext.map((idea) => [idea.index, idea.state])).toEqual([
      [1, 'saved'],
      [0, 'done'],
    ]);
  });

  it('refuses a colleague’s lesson plan or goal, and checks AI access first', async () => {
    const world = makeWorld();
    const s = await gradedClass(world);
    const colleague = colleagueOf(s.actor);
    await planOf(world, colleague, null, 'plan-2');
    const goal = valueOf(
      await new CreateGoal(world).execute({ actor: colleague, input: goalInput }),
    );
    const write = (extra: object, actor = s.actor) =>
      new WriteReflection(world).execute({
        actor,
        answers,
        lessonPlanId: '',
        goalId: '',
        ...extra,
      });
    expect(await write({ lessonPlanId: 'plan-2' })).toEqual(notFound);
    expect(await write({ goalId: goal.id })).toEqual(notFound);
    expect(await write({ answers: { wentWell: ' ', didnt: '', tryNext: '' } })).toMatchObject({
      ok: false,
      error: { field: 'wentWell' },
    });
    const unconfirmed = (await signedUpUnconfirmed(world, 'new@school.edu')).user;
    expect(await write({}, unconfirmed)).toMatchObject({
      ok: false,
      error: { code: 'email_unconfirmed' },
    });
    expect(await world.reflections.listByOwner(unconfirmed.schoolId, unconfirmed.id)).toEqual([]);
    expect(world.jobs.all()).toEqual([]);
  });

  it('marks coaching failed when the coach fails, and tries again on request', async () => {
    const world = makeWorld();
    const { user: actor } = await signedUp(world);
    const reflection = valueOf(
      await new WriteReflection(world).execute({ actor, answers, lessonPlanId: '', goalId: '' }),
    );
    await runJobs(world, new FakeReflectionCoach('ai_unavailable'));
    expect((await overview(world, actor)).reflections[0]?.coachingStatus).toBe('failed');

    const ref = { actor, reflectionId: reflection.reflection.id };
    expect(await new RetryCoaching(world).execute(colleagueOfRef(ref))).toEqual(notFound);
    valueOf(await new RetryCoaching(world).execute(ref));
    await runJobs(world);
    expect((await overview(world, actor)).reflections[0]?.coachingStatus).toBe('ready');
    expect(await new RetryCoaching(world).execute(ref)).toMatchObject({
      ok: false,
      error: { field: 'coaching' },
    });
  });

  it('shows coaching that never came back as failed, so it can be asked again', async () => {
    const world = makeWorld();
    const { user: actor } = await signedUp(world);
    const reflection = valueOf(
      await new WriteReflection(world).execute({ actor, answers, lessonPlanId: '', goalId: '' }),
    );
    world.clock.advanceBy(16 * 60 * 1000);
    expect((await overview(world, actor)).reflections[0]?.coachingStatus).toBe('failed');
    expect(
      valueOf(
        await new RetryCoaching(world).execute({ actor, reflectionId: reflection.reflection.id }),
      ).job.kind,
    ).toBe('growth.coach');
  });

  it('lets only the owner see, change or delete a reflection', async () => {
    const world = makeWorld();
    const { user: actor } = await signedUp(world);
    const reflection = valueOf(
      await new WriteReflection(world).execute({ actor, answers, lessonPlanId: '', goalId: '' }),
    );
    await runJobs(world);
    const ref = { actor, reflectionId: reflection.reflection.id };
    for (const other of [colleagueOf(actor), colleagueOf(actor, 'school_admin')]) {
      expect((await overview(world, other)).reflections).toEqual([]);
      expect(
        await new SetIdea(world).execute({ ...ref, actor: other, index: 0, state: 'saved' }),
      ).toEqual(notFound);
      expect(await new DeleteReflection(world).execute({ ...ref, actor: other })).toEqual(notFound);
    }
    valueOf(await new DeleteReflection(world).execute(ref));
    expect((await overview(world, actor)).reflections).toEqual([]);
    expect(
      await new DeleteReflection(world).execute({
        actor,
        reflectionId: 'missing' as ReflectionId,
      }),
    ).toEqual(notFound);
  });
});

const colleagueOfRef = (ref: { actor: User; reflectionId: ReflectionId }) => ({
  ...ref,
  actor: colleagueOf(ref.actor),
});

describe('Growth coach: material reviews', () => {
  it('reviews the teacher’s own plan with names taken out, and keeps the review', async () => {
    const world = makeWorld();
    const s = await gradedClass(world);
    await planOf(world, s.actor, s.cls.id);
    valueOf(
      await new RequestMaterialReview(world).execute({ actor: s.actor, lessonPlanId: 'plan-1' }),
    );
    await runJobs(world);

    const [request] = world.materialReviewer.requests;
    expect(request).toMatchObject({
      subject: s.cls.subject,
      grade: s.cls.grade,
      language: s.actor.language,
      plan: { kind: 'conversational_english', hook: '[student] shares a pizza' },
    });
    expect(JSON.stringify(request)).not.toContain('Cara');
    const [review] = (await overview(world, s.actor)).reviews;
    expect(review).toMatchObject({
      ownerId: s.actor.id,
      lessonPlanId: 'plan-1',
      planTitle: 'Fractions week',
    });
  });

  it('refuses a blank plan, a colleague’s plan, and lets only the owner delete', async () => {
    const world = makeWorld();
    const { user: actor } = await signedUp(world);
    const colleague = colleagueOf(actor);
    await planOf(world, colleague, null, 'plan-2');
    await world.lessonPlans.save(
      aLessonPlan({ id: 'plan-3' as LessonPlanId, schoolId: actor.schoolId, teacherId: actor.id }),
    );
    const request = (lessonPlanId: string, who = actor) =>
      new RequestMaterialReview(world).execute({ actor: who, lessonPlanId });
    expect(await request('plan-2')).toEqual(notFound);
    expect(await request('plan-3')).toMatchObject({ ok: false, error: { field: 'plan' } });

    valueOf(await request('plan-2', colleague));
    await runJobs(world);
    const [review] = (await overview(world, colleague)).reviews;
    if (review === undefined) throw new Error('no review');
    expect((await overview(world, actor)).reviews).toEqual([]);
    const ref = { reviewId: review.id };
    expect(await new DeleteMaterialReview(world).execute({ ...ref, actor })).toEqual(notFound);
    valueOf(await new DeleteMaterialReview(world).execute({ ...ref, actor: colleague }));
    expect(
      await new DeleteMaterialReview(world).execute({
        actor: colleague,
        reviewId: 'gone' as MaterialReviewId,
      }),
    ).toEqual(notFound);
  });

  it('records nothing when the reviewer fails', async () => {
    const world = makeWorld();
    const { user: actor } = await signedUp(world);
    await planOf(world, actor, null);
    valueOf(await new RequestMaterialReview(world).execute({ actor, lessonPlanId: 'plan-1' }));
    await runJobs(world, world.reflectionCoach, new FakeMaterialReviewer('invalid_output'));
    expect((await overview(world, actor)).reviews).toEqual([]);
    expect(world.jobs.all()[0]?.status).toBe('failed');
  });
});

describe('Growth coach: usage for the super admin', () => {
  it('gives the super admin counts only, and refuses everyone else', async () => {
    const world = makeWorld();
    const { user: actor } = await signedUp(world);
    valueOf(await new CreateGoal(world).execute({ actor, input: goalInput }));
    valueOf(
      await new WriteReflection(world).execute({ actor, answers, lessonPlanId: '', goalId: '' }),
    );
    const admin = aUser({ role: 'super_admin' });
    expect(valueOf(await new GetGrowthUsage(world).execute({ actor: admin }))).toEqual({
      teachers: 1,
      goals: 1,
      reflections: 1,
      reviews: 0,
    });
    expect(await new GetGrowthUsage(world).execute({ actor })).toMatchObject({
      ok: false,
      error: { code: 'forbidden' },
    });
  });
});
