import { describe, expect, it } from 'vitest';
import {
  IssuePortalLink,
  OpenFamilyPortal,
  ReadFamilySchoolLogo,
  RemoveSchoolLogo,
  UploadSchoolLogo,
} from '../src/index.ts';
import { gradedClass, valueOf } from './classroom.ts';
import { makeWorld } from './world.ts';

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2]);

async function family() {
  const world = makeWorld();
  const room = await gradedClass(world);
  const { url } = valueOf(
    await new IssuePortalLink(world).execute({
      actor: room.actor,
      classId: room.cls.id,
      studentId: room.ana.id,
    }),
  );
  return { world, room, token: url.split('/p/')[1] ?? '' };
}

describe('the school logo in the family portal', () => {
  it('shows the school’s logo through the family’s link, and none once removed', async () => {
    const { world, room, token } = await family();
    const portal = async () =>
      valueOf(await new OpenFamilyPortal(world).execute({ token, timeZone: 'UTC' }));
    expect((await portal()).logoKey).toBeNull();
    expect(valueOf(await new ReadFamilySchoolLogo(world).execute({ token }))).toBeNull();

    const school = valueOf(
      await new UploadSchoolLogo(world).execute({ actor: room.actor, bytes: png }),
    );
    expect((await portal()).logoKey).toBe(school.logoKey);
    expect(valueOf(await new ReadFamilySchoolLogo(world).execute({ token }))).toEqual({
      bytes: png,
      contentType: 'image/png',
    });

    valueOf(await new RemoveSchoolLogo(world).execute({ actor: room.actor }));
    expect((await portal()).logoKey).toBeNull();
    expect(valueOf(await new ReadFamilySchoolLogo(world).execute({ token }))).toBeNull();
  });

  it('shows nothing through an unknown link', async () => {
    const { world } = await family();
    expect(await new ReadFamilySchoolLogo(world).execute({ token: 'wrong' })).toEqual({
      ok: false,
      error: { code: 'not_found' },
    });
  });
});
