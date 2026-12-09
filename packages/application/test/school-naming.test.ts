import { describe, expect, it } from 'vitest';
import { startSampleSchool, type SchoolId, type UserId } from '@thp/domain';
import { aSchool, aUser } from '@thp/testing';
import { NameSchool, UpdateSchool, UpdateSchoolDetails } from '../src/index.ts';
import { makeWorld, signedUp, type World } from './world.ts';

const taken = (field: string) => ({ ok: false, error: { field, code: 'taken' } });
const placeholder = { ok: false, error: { field: 'name', code: 'placeholder' } };

async function otherSchool(world: World, name: string) {
  await world.schools.save(aSchool({ id: 'other-school' as SchoolId, name }));
}

const nameOf = async (world: World, id: SchoolId) => (await world.schools.findById(id))?.name;

describe('NameSchool', () => {
  it('asks a new teacher to name their school while it is still "My School"', async () => {
    const world = makeWorld();
    const { user, school } = await signedUp(world);
    const naming = new NameSchool(world);

    expect(await naming.isNeeded(user)).toBe(true);
    expect(await naming.execute({ actor: user, name: 'Escuela Luna', town: '' })).toMatchObject({
      ok: true,
    });
    expect(await nameOf(world, school.id)).toBe('Escuela Luna');
    expect(await naming.isNeeded(user)).toBe(false);
  });

  it('refuses "My School" in any language, and a blank name', async () => {
    const world = makeWorld();
    const { user } = await signedUp(world);
    const naming = new NameSchool(world);

    expect(await naming.execute({ actor: user, name: ' my school ', town: '' })).toEqual(
      placeholder,
    );
    expect(await naming.execute({ actor: user, name: 'MI ESCUELA', town: '' })).toEqual(
      placeholder,
    );
    expect(await naming.execute({ actor: user, name: '  ', town: '' })).toEqual({
      ok: false,
      error: { field: 'name', code: 'required' },
    });
  });

  it('asks for the town when another school has the name, and adds it to the name', async () => {
    const world = makeWorld();
    const { user, school } = await signedUp(world);
    await otherSchool(world, 'Colegio San José');
    const naming = new NameSchool(world);

    expect(await naming.execute({ actor: user, name: 'colegio san jose', town: '' })).toEqual(
      taken('town'),
    );
    await naming.execute({ actor: user, name: 'Colegio San José', town: 'Ponce' });
    expect(await nameOf(world, school.id)).toBe('Colegio San José (Ponce)');
  });

  it('asks for another name when the name with the town is taken too', async () => {
    const world = makeWorld();
    const { user } = await signedUp(world);
    await otherSchool(world, 'Colegio San José (Ponce)');
    await world.schools.save(aSchool({ id: 'third' as SchoolId, name: 'Colegio San José' }));

    expect(
      await new NameSchool(world).execute({ actor: user, name: 'Colegio San José', town: 'Ponce' }),
    ).toEqual(taken('name'));
  });

  it('never asks a teacher who may not rename the school, or a sample school', async () => {
    const world = makeWorld();
    const { user, school } = await signedUp(world);
    const colleague = aUser({ id: 'colleague' as UserId, schoolId: school.id, email: 'c@x.edu' });
    const naming = new NameSchool(world);
    expect(await naming.isNeeded(colleague)).toBe(false);
    expect(await naming.execute({ actor: colleague, name: 'Mine', town: '' })).toEqual({
      ok: false,
      error: { code: 'forbidden' },
    });

    await world.sampleSchools.save(
      startSampleSchool({ schoolId: school.id, now: world.clock.now() }),
    );
    expect(await naming.isNeeded(user)).toBe(false);
  });
});

describe('renaming a school in Settings or as super admin', () => {
  it('refuses a name another school uses, and "My School"', async () => {
    const world = makeWorld();
    const { user, school } = await signedUp(world);
    await otherSchool(world, 'Escuela Sol');
    const rename = (name: string) =>
      new UpdateSchoolDetails(world).execute({
        actor: user,
        schoolId: school.id,
        details: { name },
      });

    expect(await rename('ESCUELA SOL')).toEqual(taken('name'));
    expect(await rename('My School')).toEqual(placeholder);
    expect(await rename('Escuela Sol (Ponce)')).toMatchObject({ ok: true });
  });

  it('keeps saving a school whose old name another school shares, if the name is unchanged', async () => {
    const world = makeWorld();
    const { user, school } = await signedUp(world);
    await new NameSchool(world).execute({ actor: user, name: 'Escuela Sol', town: '' });
    await otherSchool(world, 'Escuela Sol');

    expect(
      await new UpdateSchoolDetails(world).execute({
        actor: user,
        schoolId: school.id,
        details: { name: 'Escuela Sol', phone: '555' },
      }),
    ).toMatchObject({ ok: true });
  });

  it('applies the same rule to the super admin', async () => {
    const world = makeWorld();
    const { school } = await signedUp(world);
    await otherSchool(world, 'Escuela Sol');
    const root = aUser({ id: 'root' as UserId, role: 'super_admin', email: 'root@x.edu' });

    expect(
      await new UpdateSchool(world).execute({
        actor: root,
        schoolId: school.id,
        details: { name: 'Escuela Sol' },
      }),
    ).toEqual(taken('name'));
  });
});
