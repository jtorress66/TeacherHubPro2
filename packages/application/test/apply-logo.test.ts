import { describe, expect, it } from 'vitest';
import {
  NewApplicationLink,
  OpenApplicationForm,
  ReadApplicationSchoolLogo,
  RemoveSchoolLogo,
  SaveAdmissionSettings,
  UploadSchoolLogo,
} from '../src/index.ts';
import { valueOf } from './classroom.ts';
import { makeWorld, signedUp } from './world.ts';

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 1, 2]);
const notFound = { ok: false, error: { code: 'not_found' } };

async function school() {
  const world = makeWorld();
  const { user: owner } = await signedUp(world);
  const settings = valueOf(
    await new SaveAdmissionSettings(world).execute({
      actor: owner,
      enabled: true,
      grades: ['K'],
      schoolYears: ['2027-2028'],
      welcome: '',
    }),
  );
  return { world, owner, code: settings.code };
}

describe('the school logo on the online application', () => {
  it('shows the school’s logo through its application link, and none once removed', async () => {
    const { world, owner, code } = await school();
    const form = async () => valueOf(await new OpenApplicationForm(world).execute({ code }));
    const logo = async () => valueOf(await new ReadApplicationSchoolLogo(world).execute({ code }));
    expect((await form()).logoKey).toBeNull();
    expect(await logo()).toBeNull();

    const uploaded = valueOf(await new UploadSchoolLogo(world).execute({ actor: owner, bytes: png }));
    expect((await form()).logoKey).toBe(uploaded.logoKey);
    expect(await logo()).toEqual({ bytes: png, contentType: 'image/png' });

    valueOf(await new RemoveSchoolLogo(world).execute({ actor: owner }));
    expect((await form()).logoKey).toBeNull();
    expect(await logo()).toBeNull();
  });

  it('shows nothing through an unknown, replaced or closed link', async () => {
    const { world, owner, code } = await school();
    valueOf(await new UploadSchoolLogo(world).execute({ actor: owner, bytes: png }));
    const read = (c: string) => new ReadApplicationSchoolLogo(world).execute({ code: c });
    expect(await read('wrong')).toEqual(notFound);

    const fresh = valueOf(await new NewApplicationLink(world).execute({ actor: owner }));
    expect(await read(code)).toEqual(notFound);
    expect((await read(fresh.code)).ok).toBe(true);

    valueOf(
      await new SaveAdmissionSettings(world).execute({
        actor: owner,
        enabled: false,
        grades: ['K'],
        schoolYears: ['2027-2028'],
        welcome: '',
      }),
    );
    expect(await read(fresh.code)).toEqual(notFound);
  });
});
