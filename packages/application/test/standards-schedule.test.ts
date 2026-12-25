import { describe, expect, it } from 'vitest';
import type { SchoolId, UserId } from '@thp/domain';
import { aUser } from '@thp/testing';
import {
  ChooseClassMap,
  ChooseEarlierSkill,
  GetClassMap,
  GetSchoolMaps,
  GetStandardsSchedule,
  ListStandardsSchedules,
  MarkStandardTaught,
  SaveStandardsSchedule,
  SetAssignmentStandards,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld } from './world.ts';

const fractions = 'CCSS.Math.Content.4.NF.A.1';
const before = 'CCSS.Math.Content.3.NF.A.1';
const forbidden = { ok: false, error: { code: 'forbidden' } };
const notFound = { ok: false, error: { code: 'not_found' } };
const timeZone = 'America/Puerto_Rico';
const choice = { standardsList: 'common_core', subject: 'math', grade: '4' };
const outsider = aUser({ id: 'u-9' as UserId, schoolId: 'school-9' as SchoolId, email: 'o@x.edu' });

async function setUp() {
  const world = makeWorld();
  const setup = await gradedClass(world);
  const { actor } = setup;
  const ref = { actor, classId: setup.cls.id };
  valueOf(await new ChooseClassMap(world).execute({ ...ref, choice }));
  const save = (months: Record<string, string>, firstMonth = '1', who = actor) =>
    new SaveStandardsSchedule(world).execute({ actor: who, choice, firstMonth, months });
  const open = (who = actor) => new GetStandardsSchedule(world).execute({ actor: who, choice });
  const map = async () => {
    const view = valueOf(await new GetClassMap(world).execute({ ...ref, timeZone }));
    if (view.chosen === null) throw new Error('no map');
    return view.chosen.map;
  };
  const row = async () => (await map()).rows.find((r) => r.standard.code === fractions);
  // The test clock's month, in a school year that starts in January.
  const thisMonth = world.clock.now().getUTCMonth() + 1;
  return { world, setup, actor, ref, save, open, map, row, thisMonth };
}

describe('the school’s schedule', () => {
  it('starts with every standard of the grade, no month chosen and nothing guessed', async () => {
    const { open } = await setUp();
    const view = valueOf(await open());
    expect(view.standards.map(({ code }) => code)).toContain(fractions);
    expect(view).toMatchObject({ firstMonth: null, months: {}, saved: false });
  });

  it('saves the months, and the class’s map and the school’s show them', async () => {
    const { world, actor, save, open, row, map, thisMonth } = await setUp();
    expect(await row()).toMatchObject({ month: null, timing: null });
    valueOf(await save({ [fractions]: String(thisMonth) }));
    expect(valueOf(await open())).toMatchObject({
      firstMonth: 1,
      months: { [fractions]: thisMonth },
      saved: true,
    });
    expect(await row()).toMatchObject({ month: thisMonth, timing: 'on_time' });
    expect((await map()).scheduled).toBe(true);
    const school = valueOf(await new GetSchoolMaps(world).execute({ actor, timeZone }));
    expect(school.maySchedule).toBe(true);
    expect(school.maps[0]?.rows.find((r) => r.standard.code === fractions)).toMatchObject({
      month: thisMonth,
      behind: 0,
    });
  });

  it('starts another grade’s schedule on the month the school already said', async () => {
    const { world, actor, save } = await setUp();
    valueOf(await save({ [fractions]: '9' }, '8'));
    const fifth = { ...choice, grade: '5' };
    const view = valueOf(await new GetStandardsSchedule(world).execute({ actor, choice: fifth }));
    expect(view).toMatchObject({ firstMonth: 8, months: {}, saved: false });
  });

  it('is removed when it is saved without any month', async () => {
    const { save, open, map } = await setUp();
    valueOf(await save({ [fractions]: '9' }));
    valueOf(await save({ [fractions]: '' }));
    expect(valueOf(await open())).toMatchObject({ saved: false });
    expect((await map()).scheduled).toBe(false);
  });

  it('lists what classes follow and what is scheduled, with how much of it', async () => {
    const { world, actor, save } = await setUp();
    const list = async () => valueOf(await new ListStandardsSchedules(world).execute({ actor }));
    expect(await list()).toMatchObject([{ basis: { grade: '4' }, classes: 1, scheduled: 0 }]);
    valueOf(await save({ [fractions]: '9' }));
    const [one] = await list();
    expect(one).toMatchObject({ classes: 1, scheduled: 1 });
    expect(one?.standards).toBeGreaterThan(20);
  });

  it('is only for whoever runs the school: a principal sees it on the map', async () => {
    const { world, setup, save, open } = await setUp();
    valueOf(await save({ [fractions]: '9' }));
    for (const role of ['teacher', 'principal'] as const) {
      const other = colleagueOf(setup.actor, role);
      expect(await open(other)).toEqual(forbidden);
      expect(await save({ [fractions]: '3' }, '1', other)).toEqual(forbidden);
      expect(await new ListStandardsSchedules(world).execute({ actor: other })).toEqual(forbidden);
    }
    const principal = colleagueOf(setup.actor, 'principal');
    const view = valueOf(await new GetSchoolMaps(world).execute({ actor: principal, timeZone }));
    expect(view.maySchedule).toBe(false);
    expect(view.maps[0]?.scheduled).toBe(true);
  });

  it('never reaches another school, and is off without 2.0', async () => {
    const { world, setup, save, open } = await setUp();
    valueOf(await save({ [fractions]: '9' }));
    expect((await open(outsider)).ok).toBe(false);
    expect((await save({ [fractions]: '3' }, '1', outsider)).ok).toBe(false);
    expect(valueOf(await open()).months).toEqual({ [fractions]: 9 });
    const school = await world.schools.findById(setup.actor.schoolId);
    if (school === null) throw new Error('no school');
    await world.schools.save({ ...school, preview: false });
    expect(await open()).toEqual(notFound);
    expect(await save({})).toEqual(notFound);
  });
});

describe('earlier skills', () => {
  async function struggling() {
    const found = await setUp();
    const { world, setup, ref } = found;
    const quiz = await setup.assign('Fracciones', 'Pruebas cortas', 10);
    valueOf(
      await new SetAssignmentStandards(world).execute({
        ...ref,
        assignmentId: quiz.id,
        standards: [fractions],
      }),
    );
    await setup.grade(quiz.id, [{ studentId: setup.ana.id, status: 'graded', score: 4 }]);
    const choose = (changes: Partial<{ earlier: string; chosen: boolean }> = {}, who = ref.actor) =>
      new ChooseEarlierSkill(world).execute({
        ...ref,
        actor: who,
        code: fractions,
        earlier: before,
        chosen: true,
        ...changes,
      });
    const picked = async () =>
      (await found.row())?.earlier.filter((e) => e.chosen).map((e) => e.standard.code);
    return { ...found, choose, picked };
  }

  it('waits for the teacher to choose one, and takes it back', async () => {
    const { choose, picked } = await struggling();
    expect(await picked()).toEqual([]);
    valueOf(await choose());
    valueOf(await choose());
    expect(await picked()).toEqual([before]);
    valueOf(await choose({ chosen: false }));
    expect(await picked()).toEqual([]);
  });

  it('takes only what the map suggests, from the class’s own teacher', async () => {
    const { setup, choose, picked } = await struggling();
    expect(await choose({ earlier: 'CCSS.Math.Content.3.MD.A.1' })).toEqual(notFound);
    expect(await choose({}, colleagueOf(setup.actor))).toEqual(forbidden);
    expect(await choose({}, outsider)).toEqual(notFound);
    expect(await picked()).toEqual([]);
  });

  it('stays when the standard is marked as taught', async () => {
    const { world, ref, choose, picked } = await struggling();
    valueOf(await choose());
    valueOf(
      await new MarkStandardTaught(world).execute({
        ...ref,
        code: fractions,
        taught: true,
        timeZone,
      }),
    );
    expect(await picked()).toEqual([before]);
  });
});
