import { describe, expect, it } from 'vitest';
import type { SchoolId, User } from '@thp/domain';
import { SetSchoolPreview } from '../src/index.ts';
import { valueOf } from './classroom.ts';
import { makeWorld as baseWorld, signedUp, type World } from './world.ts';

/** The super admin below is the platform owner (OWNER_EMAIL), who alone turns 2.0 off or on for a school. */
const makeWorld = () => ({ ...baseWorld(), ownerEmail: 'root@platform.edu' });
const forbidden = { ok: false, error: { code: 'forbidden' } };

async function setup() {
  const world = makeWorld();
  const { user: teacher } = await signedUp(world, 'pilot@school.edu');
  const { user } = await signedUp(world, 'root@platform.edu');
  const root: User = { ...user, role: 'super_admin' };
  return { world, teacher, root };
}

const setPreview = (
  world: World & { ownerEmail: string | null },
  actor: User,
  schoolId: SchoolId,
  on: boolean,
) => new SetSchoolPreview(world).execute({ actor, schoolId, on });

describe('SetSchoolPreview', () => {
  it('turns 2.0 off and on again for one school, and logs each change', async () => {
    const { world, teacher, root } = await setup();

    // Every school starts with 2.0.
    expect((await world.schools.findById(teacher.schoolId))?.preview).toBe(true);
    expect(valueOf(await setPreview(world, root, teacher.schoolId, false)).preview).toBe(false);
    expect((await world.schools.findById(teacher.schoolId))?.preview).toBe(false);
    expect((await world.schools.findById(root.schoolId))?.preview).toBe(true);
    expect(valueOf(await setPreview(world, root, teacher.schoolId, true)).preview).toBe(true);

    const events = await world.auditLog.listForSchool(teacher.schoolId, 10);
    expect(events.map((event) => event.action).sort()).toEqual([
      'school_preview_turned_off',
      'school_preview_turned_on',
    ]);
    for (const event of events) expect(event).toMatchObject({ actorId: root.id, count: null });
  });

  it('logs nothing when the switch is already where it was asked to be', async () => {
    const { world, teacher, root } = await setup();

    valueOf(await setPreview(world, root, teacher.schoolId, true));

    expect(await world.auditLog.listForSchool(teacher.schoolId, 10)).toEqual([]);
  });

  it('is only for the platform owner', async () => {
    const { world, teacher, root } = await setup();
    const admin: User = { ...teacher, role: 'school_admin' };
    const otherSuperAdmin: User = { ...teacher, role: 'super_admin' };
    const preview = new SetSchoolPreview(world);

    for (const actor of [teacher, admin, otherSuperAdmin]) {
      expect(await setPreview(world, actor, teacher.schoolId, false)).toEqual(forbidden);
      expect(preview.isOpenTo(actor)).toBe(false);
    }
    expect(preview.isOpenTo(root)).toBe(true);
    expect((await world.schools.findById(teacher.schoolId))?.preview).toBe(true);
  });

  it('finds no school that does not exist', async () => {
    const { world, root } = await setup();

    expect(await setPreview(world, root, 'nowhere' as SchoolId, true)).toEqual({
      ok: false,
      error: { code: 'not_found' },
    });
  });
});
