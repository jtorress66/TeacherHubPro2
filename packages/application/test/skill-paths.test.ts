import { describe, expect, it } from 'vitest';
import type { Job, LearningPath } from '@thp/domain';
import {
  AssignLearningPath,
  GetStudentSkills,
  IssueLinks,
  ListStudentPaths,
  LearningPathHandler,
  RequestSkillPaths,
  SubmitLessonCheck,
  SuggestSkillPaths,
} from '../src/index.ts';
import { colleagueOf, valueOf } from './classroom.ts';
import { groupedClass, nf } from './support-plan-class.ts';
import { advanceDays, makeWorld, signedUp, type World } from './world.ts';

const notFound = { ok: false, error: { code: 'not_found' } };
const forbidden = { ok: false, error: { code: 'forbidden' } };

async function setUp(world: World) {
  const s = await groupedClass(world);
  const suggest = () => new SuggestSkillPaths(world).execute({ actor: s.actor, classId: s.cls.id });
  const request = (studentIds = [s.ana.id, s.ben.id, s.cara.id], studentSupports = false) =>
    new RequestSkillPaths(world).execute({
      actor: s.actor,
      classId: s.cls.id,
      studentIds,
      subject: 'math',
      grade: '4',
      studentSupports,
    });
  const run = async (job: Job): Promise<LearningPath> => {
    const done = valueOf(await new LearningPathHandler(world).handle(job));
    const path = await world.learningPaths.findById(job.schoolId, done.pathId);
    if (path === null) throw new Error('no path saved');
    return path;
  };
  return { ...s, suggest, request, run };
}

describe('SuggestSkillPaths', () => {
  it('suggests each student the path their confirmed levels call for, by name', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const { rows } = valueOf(await s.suggest());
    expect(rows.map((row) => [row.name, row.focus?.focus ?? null])).toEqual([
      ['Ben Acosta', 'reteach'],
      ['Cara Morales', null],
      ['Ana Zayas', 'reteach'],
    ]);
    expect(rows[0]?.focus?.standards.map((standard) => standard.code)).toEqual([nf]);
    expect(rows[0]?.focus?.standards[0]?.description).toContain('Compare two fractions');
    expect(rows.every((row) => row.current === null)).toBe(true);
  });

  it('shows the path already drafted or assigned for the same standards', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const [job] = valueOf(await s.request([s.ana.id]));
    if (job === undefined) throw new Error('no job');
    const path = await s.run(job);
    const anaRow = async () =>
      valueOf(await s.suggest()).rows.find((row) => row.studentId === s.ana.id);
    expect((await anaRow())?.current).toEqual({ pathId: path.id, status: 'draft' });
    valueOf(await new AssignLearningPath(world).execute({ actor: s.actor, pathId: path.id }));
    expect((await anaRow())?.current).toEqual({ pathId: path.id, status: 'assigned' });
  });

  it('is only for the class’s teacher; another school does not find the class', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    expect(
      await new SuggestSkillPaths(world).execute({
        actor: colleagueOf(s.actor),
        classId: s.cls.id,
      }),
    ).toEqual(forbidden);
    const other = await signedUp(world, 'other@school.edu');
    expect(
      await new SuggestSkillPaths(world).execute({ actor: other.user, classId: s.cls.id }),
    ).toEqual(notFound);
  });
});

describe('RequestSkillPaths', () => {
  it('drafts short paths for the ticked students with a suggestion, at their kind’s level', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const jobs = valueOf(await s.request());
    expect(jobs).toHaveLength(2);
    const [first] = jobs;
    if (first === undefined) throw new Error('no job');
    const path = await s.run(first);
    expect(path).toMatchObject({
      status: 'draft',
      focus: 'reteach',
      standards: [nf],
      level: 2,
      subject: 'math',
    });
    expect(world.pathWriter.requests[0]).toMatchObject({
      focus: 'reteach',
      level: 2,
      lessonCount: 4,
      topic: null,
      standards: [{ code: nf }],
    });
  });

  it('builds in each ticked student’s own support areas when the teacher keeps that on', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    for (const student of [s.ana, s.ben, s.cara]) {
      await world.studentProfiles.save({
        id: student.id,
        schoolId: s.actor.schoolId,
        supports: ['one_at_a_time'],
        interests: [],
        shared: [],
        updatedAt: null,
      });
    }
    const supportsOf = (jobs: readonly Job[]) =>
      jobs.map(
        (job) => (job.payload as { request: { supports: readonly string[] } }).request.supports,
      );

    expect(supportsOf(valueOf(await s.request(undefined, true)))).toEqual([
      ['attention'],
      ['attention'],
    ]);
    expect(supportsOf(valueOf(await s.request()))).toEqual([[], []]);
  });

  it('sends the writer no student data: no names, IDs or scores', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    for (const job of valueOf(await s.request())) await s.run(job);
    const sent = JSON.stringify(world.pathWriter.requests);
    for (const secret of ['Ana', 'Zayas', 'Ben', s.ana.id, s.ben.id, s.cls.id, s.actor.id, '40']) {
      expect(sent).not.toContain(secret);
    }
  });

  it('refuses a class without suggestions, another school, and a lapsed plan', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    expect(await s.request([s.cara.id])).toEqual(notFound);
    const other = await signedUp(world, 'other@school.edu');
    expect(
      await new RequestSkillPaths(world).execute({
        actor: other.user,
        classId: s.cls.id,
        studentIds: [s.ana.id],
        subject: 'math',
        grade: '4',
      }),
    ).toEqual(notFound);
    expect(
      await new RequestSkillPaths(world).execute({
        actor: colleagueOf(s.actor),
        classId: s.cls.id,
        studentIds: [s.ana.id],
        subject: 'math',
        grade: '4',
      }),
    ).toEqual(forbidden);
    expect(await s.request().then((r) => r.ok)).toBe(true);
    advanceDays(world, 60);
    expect(await s.request()).toEqual({ ok: false, error: { code: 'subscription_required' } });
  });

  it('practice on a path never changes a skill level', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const skills = () =>
      new GetStudentSkills(world).execute({
        actor: s.actor,
        classId: s.cls.id,
        studentId: s.ana.id,
      });
    const before = valueOf(await skills());
    const [job] = valueOf(await s.request([s.ana.id]));
    if (job === undefined) throw new Error('no job');
    const path = await s.run(job);
    valueOf(await new AssignLearningPath(world).execute({ actor: s.actor, pathId: path.id }));
    const links = valueOf(
      await new IssueLinks(world).execute({ actor: s.actor, classId: s.cls.id }),
    );
    const token = links.find((row) => row.student.id === s.ana.id)?.token ?? '';
    for (const [lesson, { checks }] of path.lessons.entries()) {
      valueOf(
        await new SubmitLessonCheck(world).execute({
          token,
          pathId: path.id,
          lesson,
          answers: checks.map((check) => check.answer),
        }),
      );
    }
    expect(valueOf(await skills())).toEqual(before);
    const [onLink] = valueOf(await new ListStudentPaths(world).execute({ token }));
    expect(onLink).toMatchObject({ focus: 'reteach', standards: [nf], done: 4, total: 4 });
  });
});
