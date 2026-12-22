import { describe, expect, it } from 'vitest';
import type { ObservationId, SchoolId, UserId } from '@thp/domain';
import { aUser } from '@thp/testing';
import {
  AddStudent,
  DeleteObservation,
  GetObservations,
  SaveObservation,
  SetStudentSupports,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld, type World } from './world.ts';

const notFound = { ok: false, error: { code: 'not_found' } };
const timeZone = 'America/Puerto_Rico';
const day = 24 * 60 * 60 * 1000;

async function setUp(world: World) {
  const setup = await gradedClass(world);
  const school = await world.schools.findById(setup.actor.schoolId);
  if (school === null) throw new Error('no school');
  await world.schools.save({ ...school, preview: true });
  const ref = { actor: setup.actor, classId: setup.cls.id, studentId: setup.ana.id, timeZone };
  const today = () => world.clock.now().toISOString().slice(0, 10);
  const save = (changes: Partial<Parameters<SaveObservation['execute']>[0]> = {}) =>
    new SaveObservation(world).execute({
      ...ref,
      seenOn: today(),
      sightings: ['loses_place'],
      ...changes,
    });
  const log = async () => valueOf(await new GetObservations(world).execute(ref));
  return { ...setup, school, ref, today, save, log };
}

describe('the observation log', () => {
  it('keeps what the teacher saw, the latest first, with the student and class', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    valueOf(await s.save());
    world.clock.advanceBy(2 * day);
    valueOf(await s.save({ sightings: ['forgets_steps'], tried: 'breaks', helped: 'yes' }));
    const log = await s.log();
    expect(log.student.id).toBe(s.ana.id);
    expect(log.observations.map((o) => o.sightings)).toEqual([['forgets_steps'], ['loses_place']]);
    expect(log.tried.helped).toEqual([{ support: 'breaks', times: 1 }]);
    expect(log.patterns?.map((p) => p.area)).toEqual(['reading', 'memory']);
  });

  it('changes an entry in place, and refuses what the rules refuse', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const saved = valueOf(await s.save());
    valueOf(
      await s.save({ observationId: saved.id, sightings: ['reads_slowly'], detail: 'Page 2' }),
    );
    const { observations } = await s.log();
    expect(observations).toHaveLength(1);
    expect(observations[0]).toMatchObject({ sightings: ['reads_slowly'], detail: 'Page 2' });
    expect(await s.save({ detail: 'Maybe ADHD' })).toEqual({
      ok: false,
      error: { field: 'detail', code: 'names_a_condition' },
    });
    expect(await s.save({ observationId: 'nope' as ObservationId })).toEqual(notFound);
  });

  it('uses the teacher’s own calendar day', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    // An hour after midnight UTC it is still the day before in Puerto Rico.
    world.clock.advanceBy(day - (world.clock.now().getTime() % day) + 60 * 60 * 1000);
    expect(await s.save()).toEqual({
      ok: false,
      error: { field: 'seenOn', code: 'not_allowed' },
    });
  });

  it('suggests supports the student does not have yet, then the specialist', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    valueOf(
      await new SetStudentSupports(world).execute({
        ...s.ref,
        supports: ['read_aloud'],
        interests: [],
      }),
    );
    for (const changes of [{}, { tried: 'read_aloud', helped: 'no' }, {}]) {
      valueOf(await s.save(changes));
      world.clock.advanceBy(9 * day);
    }
    const [reading] = (await s.log()).patterns ?? [];
    expect(reading?.suggestion).toBe('try_supports');
    expect(reading?.toTry).not.toContain('read_aloud');
    for (let entry = 0; entry < 3; entry += 1) {
      valueOf(await s.save());
      world.clock.advanceBy(9 * day);
    }
    expect((await s.log()).patterns?.[0]?.suggestion).toBe('talk_to_specialist');
  });

  it('suggests nothing where the school turned student flags off, but still logs', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const features = { ...s.school.features, studentFlags: false };
    await world.schools.save({ ...s.school, preview: true, features });
    valueOf(await s.save());
    const log = await s.log();
    expect(log.observations).toHaveLength(1);
    expect(log.patterns).toBeNull();
  });
});

describe('who can reach an entry', () => {
  it('only the teacher who wrote it: not the school’s admin', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const saved = valueOf(await s.save());
    const admin = aUser({
      id: 'admin-1' as UserId,
      schoolId: s.actor.schoolId,
      email: 'admin@school.edu',
      role: 'school_admin',
    });
    const asAdmin = { ...s.ref, actor: admin };
    // An admin may open the student's page, but the log there is their own: empty.
    const seen = valueOf(await new GetObservations(world).execute(asAdmin));
    expect(seen.observations).toEqual([]);
    expect(seen.patterns).toEqual([]);
    const change = { ...asAdmin, observationId: saved.id };
    expect(
      await new SaveObservation(world).execute({
        ...change,
        seenOn: s.today(),
        sightings: ['reads_slowly'],
      }),
    ).toEqual(notFound);
    expect(await new DeleteObservation(world).execute(change)).toEqual(notFound);
    expect((await s.log()).observations[0]?.sightings).toEqual(['loses_place']);
  });

  it('not a colleague or another school', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const saved = valueOf(await s.save());
    const outsider = aUser({ id: 'outsider' as UserId, schoolId: 'school-x' as SchoolId });
    for (const actor of [colleagueOf(s.actor), outsider]) {
      const input = { ...s.ref, actor, observationId: saved.id };
      const entry = { seenOn: s.today(), sightings: ['reads_slowly'] };
      expect((await new GetObservations(world).execute(input)).ok).toBe(false);
      expect((await new SaveObservation(world).execute({ ...input, ...entry })).ok).toBe(false);
      expect((await new DeleteObservation(world).execute(input)).ok).toBe(false);
    }
    expect((await s.log()).observations[0]?.sightings).toEqual(['loses_place']);
  });

  it('an entry opens only from its own student’s page', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const saved = valueOf(await s.save());
    const other = valueOf(
      await new AddStudent(world).execute({
        actor: s.actor,
        classId: s.cls.id,
        details: { firstName: 'Dan', lastName: 'Ruiz' },
      }),
    );
    const input = { ...s.ref, studentId: other.id, observationId: saved.id };
    const entry = { seenOn: s.today(), sightings: ['reads_slowly'] };
    expect(await new DeleteObservation(world).execute(input)).toEqual(notFound);
    expect(await new SaveObservation(world).execute({ ...input, ...entry })).toEqual(notFound);
  });

  it('nobody in a school with 2.0 turned off', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    await world.schools.save({ ...s.school, preview: false });
    expect(await s.save()).toEqual(notFound);
    expect(await new GetObservations(world).execute(s.ref)).toEqual(notFound);
  });

  it('its author deletes it for good', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const saved = valueOf(await s.save());
    expect(
      await new DeleteObservation(world).execute({ ...s.ref, observationId: saved.id }),
    ).toEqual({ ok: true, value: true });
    expect((await s.log()).observations).toEqual([]);
  });
});
