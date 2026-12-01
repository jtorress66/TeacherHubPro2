import { describe, expect, it } from 'vitest';
import type { ContactsForm, User } from '@thp/domain';
import {
  ClassPickupList,
  DeleteStudent,
  GetStudentContacts,
  IssuePortalLink,
  OpenFamilyPortal,
  SaveStudentContacts,
} from '../src/index.ts';
import { colleagueOf, gradedClass, valueOf } from './classroom.ts';
import { makeWorld } from './world.ts';

const form: ContactsForm = {
  guardians: [
    {
      name: 'María Zayas',
      relationship: 'mother',
      email: 'maria@example.com',
      cellPhone: '787-555-0100',
      workPhone: '',
      canPickUp: true,
    },
    {
      name: 'Pedro Zayas',
      relationship: 'father',
      email: '',
      cellPhone: '787-555-0111',
      workPhone: '',
      canPickUp: false,
    },
  ],
  emergency: [{ name: 'Rosa Díaz', relationship: 'grandparent', phone: '787-555-0199' }],
};

const forbidden = { ok: false, error: { code: 'forbidden' } };
const notFound = { ok: false, error: { code: 'not_found' } };

async function room() {
  const world = makeWorld();
  const r = await gradedClass(world);
  const save = (actor: User, contacts: ContactsForm = form) =>
    new SaveStudentContacts(world).execute({ actor, studentId: r.ana.id, form: contacts });
  const get = (actor: User) =>
    new GetStudentContacts(world).execute({ actor, studentId: r.ana.id });
  return { world, ...r, save, get };
}

describe('student contacts', () => {
  it('lets the class teacher and a school admin keep a student’s contacts', async () => {
    const r = await room();
    expect(valueOf(await r.get(r.actor))).toBeNull();
    const saved = valueOf(await r.save(r.actor));
    expect(saved.guardians.map((g) => g.name)).toEqual(['María Zayas', 'Pedro Zayas']);
    expect(saved.updatedAt).toEqual(r.world.clock.now());
    expect(valueOf(await r.get(colleagueOf(r.actor, 'school_admin')))).toEqual(saved);

    valueOf(await r.save(colleagueOf(r.actor, 'school_admin'), { ...form, emergency: [] }));
    expect(valueOf(await r.get(r.actor))?.emergency).toEqual([]);
  });

  it('names the field of a mistake', async () => {
    const r = await room();
    expect(
      await r.save(r.actor, {
        ...form,
        emergency: [{ name: 'Rosa Díaz', relationship: 'grandparent', phone: 'x' }],
      }),
    ).toEqual({ ok: false, error: { field: 'emergency.0.phone', code: 'invalid_format' } });
  });

  it('keeps contacts from other teachers and other schools', async () => {
    const r = await room();
    valueOf(await r.save(r.actor));
    const colleague = colleagueOf(r.actor);
    expect(await r.get(colleague)).toEqual(forbidden);
    expect(await r.save(colleague)).toEqual(forbidden);
    const other = await gradedClass(r.world, 'other@school.edu');
    expect(await r.get(other.actor)).toEqual(notFound);
    expect(await r.save(other.actor)).toEqual(notFound);
  });

  it('gives the office a pickup list for the class, by last name', async () => {
    const r = await room();
    valueOf(await r.save(r.actor));
    const list = valueOf(
      await new ClassPickupList(r.world).execute({ actor: r.actor, classId: r.cls.id }),
    );
    expect(list.map((row) => [row.student.lastName, row.pickUp, row.emergency.length])).toEqual([
      ['Acosta', [], 0],
      ['Morales', [], 0],
      ['Zayas', ['María Zayas'], 1],
    ]);
    expect(
      await new ClassPickupList(r.world).execute({
        actor: colleagueOf(r.actor),
        classId: r.cls.id,
      }),
    ).toEqual(forbidden);
  });

  it('shows the family their child’s contacts in the portal', async () => {
    const r = await room();
    const { url } = valueOf(
      await new IssuePortalLink(r.world).execute({
        actor: r.actor,
        classId: r.cls.id,
        studentId: r.ana.id,
      }),
    );
    const token = url.split('/p/')[1] ?? '';
    const open = async () =>
      valueOf(await new OpenFamilyPortal(r.world).execute({ token, timeZone: 'UTC' })).contacts;
    expect(await open()).toBeNull();
    valueOf(await r.save(r.actor));
    expect((await open())?.guardians.map((g) => g.name)).toEqual(['María Zayas', 'Pedro Zayas']);
    // A portal link can reach either parent: no one's full number or email.
    const shown = JSON.stringify(await open());
    expect(shown).toContain('•••0100');
    expect(shown).not.toContain('555-0100');
    expect(shown).not.toContain('maria@');
  });

  it('deletes a student’s contacts with the student', async () => {
    const r = await room();
    valueOf(await r.save(r.actor));
    valueOf(await new DeleteStudent(r.world).execute({ actor: r.actor, studentId: r.ana.id }));
    expect(await r.world.studentContacts.find(r.actor.schoolId, r.ana.id)).toBeNull();
  });
});
