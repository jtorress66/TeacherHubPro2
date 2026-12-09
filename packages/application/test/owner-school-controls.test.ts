import { describe, expect, it } from 'vitest';
import type { SchoolId, User } from '@thp/domain';
import {
  EndSchoolTrial,
  EraseEndedSchool,
  ExtendSchoolTrial,
  checkPaidAccess,
} from '../src/index.ts';
import { valueOf } from './classroom.ts';
import { advanceDays, makeWorld, paidFor, signedUp } from './world.ts';

// Only the platform owner (OWNER_EMAIL) ends a school's trial, gives it more days, or deletes a
// school whose trial or plan has ended. Other super admins help with support but cannot.

const forbidden = { ok: false, error: { code: 'forbidden' } };
const ownerEmail = 'owner@platform.edu';

async function platform() {
  const world = { ...makeWorld(), ownerEmail };
  const owner: User = { ...(await signedUp(world, ownerEmail)).user, role: 'super_admin' };
  await world.users.save(owner);
  const partner: User = {
    ...(await signedUp(world, 'partner@platform.edu')).user,
    role: 'super_admin',
  };
  await world.users.save(partner);
  const { user: teacher, school } = await signedUp(world, 'teacher@school.edu');
  const admin: User = { ...teacher, role: 'school_admin' };
  return { world, owner, partner, teacher, admin, school };
}

type Platform = Awaited<ReturnType<typeof platform>>;

const endTrial = (p: Platform, actor: User, schoolId: SchoolId) =>
  new EndSchoolTrial(p.world).execute({ actor, schoolId });
const erase = (p: Platform, actor: User, schoolId: SchoolId, typedName: string) =>
  new EraseEndedSchool(p.world).execute({ actor, schoolId, typedName });
const extend = (p: Platform, actor: User, schoolId: SchoolId) =>
  new ExtendSchoolTrial(p.world).execute({ actor, schoolId, days: 30 });

describe('ending a school’s trial now', () => {
  it('lets the owner end a running trial at once, and records it', async () => {
    const p = await platform();
    expect((await checkPaidAccess(p.world, p.teacher)).ok).toBe(true);

    valueOf(await endTrial(p, p.owner, p.teacher.schoolId));

    expect(await checkPaidAccess(p.world, p.teacher)).toEqual({
      ok: false,
      error: { code: 'subscription_required' },
    });
    const [event] = await p.world.auditLog.listForSchool(p.teacher.schoolId, 1);
    expect(event).toMatchObject({ actorId: p.owner.id, action: 'school_trial_ended' });
    // More days undo it.
    valueOf(await extend(p, p.owner, p.teacher.schoolId));
    expect((await checkPaidAccess(p.world, p.teacher)).ok).toBe(true);
  });

  it('is only for the owner', async () => {
    const p = await platform();
    for (const actor of [p.partner, p.admin, p.teacher]) {
      expect(await endTrial(p, actor, p.teacher.schoolId)).toEqual(forbidden);
      expect(await extend(p, actor, p.teacher.schoolId)).toEqual(forbidden);
    }
    expect((await checkPaidAccess(p.world, p.teacher)).ok).toBe(true);
  });

  it('leaves a paying school and an ended trial alone', async () => {
    const p = await platform();
    await paidFor(p.world, p.teacher.schoolId);
    expect(await endTrial(p, p.owner, p.teacher.schoolId)).toEqual({
      ok: false,
      error: { code: 'school_is_paying' },
    });
    const q = await platform();
    advanceDays(q.world, 8);
    expect(await endTrial(q, q.owner, q.teacher.schoolId)).toEqual({
      ok: false,
      error: { code: 'trial_already_over' },
    });
  });

  it('is refused for everyone when no owner is set', async () => {
    const p = await platform();
    const world = { ...p.world, ownerEmail: null };
    expect(
      await new EndSchoolTrial(world).execute({ actor: p.owner, schoolId: p.teacher.schoolId }),
    ).toEqual(forbidden);
  });
});

describe('deleting a school whose trial or plan has ended', () => {
  it('lets the owner delete it and all its data at once, with its name typed', async () => {
    const p = await platform();
    advanceDays(p.world, 8);

    expect(await erase(p, p.owner, p.teacher.schoolId, 'Wrong name')).toEqual({
      ok: false,
      error: { code: 'name_mismatch' },
    });
    valueOf(await erase(p, p.owner, p.teacher.schoolId, p.school.name));

    expect(p.world.schoolEraser.erased).toEqual([
      expect.objectContaining({ schoolId: p.teacher.schoolId, requestedBy: p.owner.id }),
    ]);
    // The record stays in the owner's own log, as the school's own log goes with it.
    const [event] = await p.world.auditLog.listForSchool(p.owner.schoolId, 1);
    expect(event).toMatchObject({
      actorId: p.owner.id,
      action: 'school_erased',
      targetId: p.teacher.schoolId,
    });
  });

  it('is only for the owner', async () => {
    const p = await platform();
    advanceDays(p.world, 8);
    for (const actor of [p.partner, p.admin, p.teacher]) {
      expect(await erase(p, actor, p.teacher.schoolId, p.school.name)).toEqual(forbidden);
    }
    expect(p.world.schoolEraser.erased).toEqual([]);
  });

  it('refuses a school still on its trial, a paying one, and a super admin’s own school', async () => {
    const p = await platform();
    const stillOpen = { ok: false, error: { code: 'school_still_open' } };
    expect(await erase(p, p.owner, p.teacher.schoolId, p.school.name)).toEqual(stillOpen);
    await paidFor(p.world, p.teacher.schoolId);
    advanceDays(p.world, 8);
    expect(await erase(p, p.owner, p.teacher.schoolId, p.school.name)).toEqual(stillOpen);
    const ownSchool = await p.world.schools.findById(p.partner.schoolId);
    expect(await erase(p, p.owner, p.partner.schoolId, ownSchool?.name ?? '')).toEqual(stillOpen);
    expect(await erase(p, p.owner, p.owner.schoolId, 'x')).toMatchObject({ ok: false });
    expect(p.world.schoolEraser.erased).toEqual([]);
  });

  it('says not found for a school that does not exist', async () => {
    const p = await platform();
    expect(await erase(p, p.owner, 'nope' as SchoolId, 'x')).toEqual({
      ok: false,
      error: { code: 'not_found' },
    });
  });
});
