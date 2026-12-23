import { describe, expect, it } from 'vitest';
import type { SchoolId, StudentId, UserId } from '@thp/domain';
import { aUser } from '@thp/testing';
import {
  ApproveSupportPlan,
  IssuePortalLink,
  OpenFamilyPortal,
  SetStudentSupports,
  ShareSupports,
} from '../src/index.ts';
import { colleagueOf, valueOf } from './classroom.ts';
import { edits, groupedClass, timeZone } from './support-plan-class.ts';
import { makeWorld, type World } from './world.ts';

/** Ana with three supports, in a school with 2.0. */
async function setUp(world: World) {
  const s = await groupedClass(world);
  const school = await world.schools.findById(s.actor.schoolId);
  if (school === null) throw new Error('no school');
  await world.schools.save({ ...school, preview: true });
  const ref = { actor: s.actor, classId: s.cls.id, studentId: s.ana.id };
  const setSupports = (supports: readonly string[]) =>
    new SetStudentSupports(world).execute({ ...ref, supports, interests: ['Baseball'] });
  valueOf(await setSupports(['read_aloud', 'visuals', 'seating']));
  const share = (supports: readonly string[], actor = s.actor) =>
    new ShareSupports(world).execute({ ...ref, actor, supports });
  const portal = async (studentId: StudentId) => {
    const { url } = valueOf(await new IssuePortalLink(world).execute({ ...ref, studentId }));
    const token = url.split('/p/')[1] ?? '';
    return valueOf(await new OpenFamilyPortal(world).execute({ token, timeZone }));
  };
  return { ...s, school, ref, setSupports, share, portal };
}

describe('sharing supports with a family', () => {
  it('shows nothing until the teacher shares, then only the supports chosen', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    expect((await s.portal(s.ana.id)).supports).toEqual([]);
    valueOf(await s.share(['visuals']));
    const portal = await s.portal(s.ana.id);
    expect(portal.supports).toEqual(['visuals']);
    for (const hidden of ['read_aloud', 'seating', 'Baseball']) {
      expect(JSON.stringify(portal)).not.toContain(hidden);
    }
    // Another child's family sees nothing of it.
    expect((await s.portal(s.ben.id)).supports).toEqual([]);
  });

  it('stops at once when the teacher stops sharing or turns the support off', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    valueOf(await s.share(['visuals', 'read_aloud']));
    valueOf(await s.setSupports(['visuals', 'seating']));
    expect((await s.portal(s.ana.id)).supports).toEqual(['visuals']);
    valueOf(await s.share([]));
    expect((await s.portal(s.ana.id)).supports).toEqual([]);
  });

  it('keeps a support a plan turned on hidden until the teacher shares it', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    valueOf(await s.share(['visuals']));
    valueOf(
      await new ApproveSupportPlan(world).execute({
        ...s.group,
        timeZone,
        edits: edits({ supports: [{ support: 'number_line', students: [s.ana.id] }] }),
      }),
    );
    expect((await s.portal(s.ana.id)).supports).toEqual(['visuals']);
    valueOf(await s.share(['visuals', 'number_line']));
    expect((await s.portal(s.ana.id)).supports).toEqual(['visuals', 'number_line']);
  });

  it('refuses a support the student does not have, and logs each change', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    expect(await s.share(['calculator'])).toEqual({
      ok: false,
      error: { field: 'shared', code: 'not_allowed' },
    });
    valueOf(await s.share(['visuals']));
    valueOf(await s.share([]));
    const actions = world.auditLog.events
      .map((event) => event.action)
      .filter((action) => action.startsWith('student_supports_'));
    expect(actions.slice(-2)).toEqual(['student_supports_shared', 'student_supports_unshared']);
  });

  it('shows nothing in a school with 2.0 turned off', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    valueOf(await s.share(['visuals']));
    await world.schools.save({ ...s.school, preview: false });
    expect((await s.portal(s.ana.id)).supports).toEqual([]);
  });

  it('is for the class’s teacher or a school admin, never a colleague or another school', async () => {
    const world = makeWorld();
    const s = await setUp(world);
    const outsider = aUser({ id: 'outsider' as UserId, schoolId: 'school-x' as SchoolId });
    expect((await s.share(['visuals'], colleagueOf(s.actor))).ok).toBe(false);
    expect((await s.share(['visuals'], outsider)).ok).toBe(false);
    expect((await s.portal(s.ana.id)).supports).toEqual([]);
    expect((await s.share(['visuals'], colleagueOf(s.actor, 'school_admin'))).ok).toBe(true);
  });
});
