import { describe, expect, it } from 'vitest';
import { trialAiUses, type SchoolId, type User } from '@thp/domain';
import { checkAiAccess, ExtendSchoolTrial } from '../src/index.ts';
import { advanceDays, makeWorld, paidFor, signedUp, type World } from './world.ts';

const usedUp = { ok: false, error: { code: 'trial_ai_used_up' } };

async function spend(world: World, user: User, times: number): Promise<void> {
  for (let i = 0; i < times; i += 1) {
    const result = await checkAiAccess(world, user);
    if (!result.ok) throw new Error(`use ${String(i + 1)} refused: ${result.error.code}`);
  }
}

const usedBy = async (world: World, schoolId: SchoolId) =>
  (await world.subscriptions.listBySchool(schoolId)).at(-1)?.trialAiUsed;

describe('the trial AI allowance', () => {
  it('allows 25 AI uses during the free trial, then explains they are used up', async () => {
    const world = makeWorld();
    const { user } = await signedUp(world);

    await spend(world, user, trialAiUses);

    expect(await checkAiAccess(world, user)).toEqual(usedUp);
    expect(await usedBy(world, user.schoolId)).toBe(trialAiUses);
  });

  it('counts a Prep Agent week as 5 uses, and refuses one that would go past 25', async () => {
    const world = makeWorld();
    const { user } = await signedUp(world);
    await spend(world, user, 18);

    expect((await checkAiAccess(world, user, 'prep_week')).ok).toBe(true);
    expect(await usedBy(world, user.schoolId)).toBe(23);
    expect(await checkAiAccess(world, user, 'prep_week')).toEqual(usedUp);
    // The 2 uses left still work one at a time.
    await spend(world, user, 2);
    expect(await usedBy(world, user.schoolId)).toBe(25);
  });

  it('has no limit once the school pays', async () => {
    const world = makeWorld();
    const { user } = await signedUp(world);
    await spend(world, user, trialAiUses);

    await paidFor(world, user.schoolId);

    await spend(world, user, 40);
  });

  it('gives a fresh 25 when the owner extends the trial', async () => {
    const world = { ...makeWorld(), ownerEmail: 'root@platform.edu' };
    const { user } = await signedUp(world);
    const { user: owner } = await signedUp(world, 'root@platform.edu');
    await world.users.save({ ...owner, role: 'super_admin' });
    await spend(world, user, trialAiUses);

    const extended = await new ExtendSchoolTrial(world).execute({
      actor: { ...owner, role: 'super_admin' },
      schoolId: user.schoolId,
      days: 14,
    });

    expect(extended.ok).toBe(true);
    await spend(world, user, trialAiUses);
    expect(await checkAiAccess(world, user)).toEqual(usedUp);
  });

  it("counts each school's uses separately", async () => {
    const world = makeWorld();
    const { user: ana } = await signedUp(world, 'ana@one.edu');
    const { user: ben } = await signedUp(world, 'ben@two.edu');
    await spend(world, ana, trialAiUses);

    expect((await checkAiAccess(world, ben)).ok).toBe(true);
    expect(await usedBy(world, ben.schoolId)).toBe(1);
  });

  it('spends nothing when the AI is refused for another reason', async () => {
    const world = makeWorld();
    const { user } = await signedUp(world);
    advanceDays(world, 8);

    expect((await checkAiAccess(world, user)).ok).toBe(false);
    expect(await usedBy(world, user.schoolId)).toBe(0);
  });
});
