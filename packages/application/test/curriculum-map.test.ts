import { describe, expect, it } from 'vitest';
import type { SchoolId, UserId } from '@thp/domain';
import { aUser } from '@thp/testing';
import {
  ChooseClassMap,
  CreateClass,
  CreatePlan,
  GetClassMap,
  GetSchoolMaps,
  MarkStandardTaught,
  SetAssignmentStandards,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld } from './world.ts';

const outsider = aUser({ id: 'u-9' as UserId, schoolId: 'school-9' as SchoolId, email: 'o@x.edu' });
const fractions = 'CCSS.Math.Content.4.NF.A.1';
const forbidden = { ok: false, error: { code: 'forbidden' } };
const notFound = { ok: false, error: { code: 'not_found' } };
const timeZone = 'America/Puerto_Rico';
const choice = { standardsList: 'common_core', subject: 'math', grade: '4' };

async function setUp() {
  const world = makeWorld();
  const setup = await gradedClass(world);
  const ref = { actor: setup.actor, classId: setup.cls.id };
  const choose = (changes: Partial<typeof choice> = {}, actor = setup.actor) =>
    new ChooseClassMap(world).execute({ ...ref, actor, choice: { ...choice, ...changes } });
  const mark = (code: string, taught = true, actor = setup.actor) =>
    new MarkStandardTaught(world).execute({ ...ref, actor, code, taught, timeZone });
  const map = async () => {
    const view = valueOf(await new GetClassMap(world).execute({ ...ref, timeZone }));
    if (view.chosen === null) throw new Error('no map');
    return view.chosen.map;
  };
  const fractionsRow = async () => (await map()).rows.find((r) => r.standard.code === fractions);
  return { world, setup, ref, choose, mark, map, fractionsRow };
}

describe('a class’s curriculum map', () => {
  it('waits for the teacher to choose what it follows, then shows the whole grade', async () => {
    const { world, ref, choose, map } = await setUp();
    expect(valueOf(await new GetClassMap(world).execute({ ...ref, timeZone })).chosen).toBeNull();
    valueOf(await choose());
    expect((await map()).summary.standards).toBeGreaterThan(20);
    expect(await choose({ subject: 'art' })).toMatchObject({ error: { field: 'subject' } });
  });

  it('joins the class’s plans, confirmed results and the teacher’s own "taught"', async () => {
    const { world, setup, ref, choose, mark, fractionsRow } = await setUp();
    valueOf(await choose());
    valueOf(
      await new CreatePlan(world).execute({
        ...ref,
        body: { kind: 'weekly', weeks: [{ weekStart: '2026-11-02', standards: [fractions] }] },
      }),
    );
    const quiz = await setup.assign('Fracciones', 'Pruebas cortas', 10);
    valueOf(
      await new SetAssignmentStandards(world).execute({
        ...ref,
        assignmentId: quiz.id,
        standards: [fractions],
      }),
    );
    await setup.grade(quiz.id, [
      { studentId: setup.ana.id, status: 'graded', score: 9 },
      { studentId: setup.ben.id, status: 'graded', score: 8 },
    ]);
    expect(await fractionsRow()).toMatchObject({
      plannedWeeks: ['2026-11-02'],
      taughtOn: null,
      tested: true,
      learned: true,
    });
    valueOf(await mark(fractions));
    expect((await fractionsRow())?.taughtOn).toBe(world.clock.now().toISOString().slice(0, 10));
    valueOf(await mark(fractions, false));
    expect((await fractionsRow())?.taughtOn).toBeNull();
  });

  it('says who may set the school schedule: whoever runs the school, not every teacher', async () => {
    const { world, setup, ref } = await setUp();
    const colleague = colleagueOf(setup.actor);
    const theirs = valueOf(
      await new CreateClass(world).execute({ actor: colleague, details: { name: 'Arte 4' } }),
    );
    const get = new GetClassMap(world);
    expect(valueOf(await get.execute({ ...ref, timeZone })).maySchedule).toBe(true);
    expect(
      valueOf(await get.execute({ actor: colleague, classId: theirs.id, timeZone })).maySchedule,
    ).toBe(false);
  });

  it('marks only standards on the map', async () => {
    const { choose, mark } = await setUp();
    expect(await mark(fractions)).toEqual(notFound);
    valueOf(await choose());
    expect(await mark('MADE.UP.1')).toEqual(notFound);
  });

  it('is closed to colleagues and other schools, and off without 2.0', async () => {
    const { world, setup, ref, choose, mark } = await setUp();
    valueOf(await choose());
    const colleague = colleagueOf(setup.actor);
    expect(await choose({}, colleague)).toEqual(forbidden);
    expect(await mark(fractions, true, colleague)).toEqual(forbidden);
    expect(await new GetClassMap(world).execute({ ...ref, actor: outsider, timeZone })).toEqual(
      notFound,
    );
    expect(await mark(fractions, true, outsider)).toEqual(notFound);
    const school = await world.schools.findById(setup.actor.schoolId);
    if (school === null) throw new Error('no school');
    await world.schools.save({ ...school, preview: false });
    expect(await new GetClassMap(world).execute({ ...ref, timeZone })).toEqual(notFound);
    expect(await new GetSchoolMaps(world).execute({ actor: setup.actor, timeZone })).toEqual(
      notFound,
    );
  });
});

describe('the school’s maps', () => {
  it('counts the classes at each stage and those without a map, for leaders only', async () => {
    const { world, setup, choose, mark } = await setUp();
    valueOf(await choose());
    valueOf(await mark(fractions));
    valueOf(
      await new CreateClass(world).execute({ actor: setup.actor, details: { name: 'Arte 4' } }),
    );
    const principal = colleagueOf(setup.actor, 'principal');
    const view = valueOf(await new GetSchoolMaps(world).execute({ actor: principal, timeZone }));
    expect(view.withoutMap).toBe(1);
    expect(view.maps).toHaveLength(1);
    expect(view.maps[0]).toMatchObject({ classes: 1, basis: { subject: 'math', grade: '4' } });
    expect(view.maps[0]?.rows.find((r) => r.standard.code === fractions)?.taught).toBe(1);
    expect(
      await new GetSchoolMaps(world).execute({ actor: colleagueOf(setup.actor), timeZone }),
    ).toEqual(forbidden);
    // Another school's leader sees their own school, never this one.
    const other = { ...outsider, role: 'principal' as const };
    expect(await new GetSchoolMaps(world).execute({ actor: other, timeZone })).toEqual(notFound);
  });
});
