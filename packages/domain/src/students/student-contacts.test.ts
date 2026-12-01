import { describe, expect, it } from 'vitest';
import type { Guardian } from '../admissions/admissions.ts';
import type { SchoolId, StudentId } from '../shared/ids.ts';
import { valueOf } from '../test-support.ts';
import {
  contactsForFamily,
  contactsFromGuardians,
  createStudentContacts,
  maxEmergencyContacts,
  maxGuardianContacts,
  pickupList,
  type ContactsForm,
} from './student-contacts.ts';

const at = new Date('2026-12-01T10:00:00Z');
const schoolId = 'school-1' as SchoolId;
const studentId = 'student-1' as StudentId;

const guardian = {
  name: 'María Rivera',
  relationship: 'mother',
  email: 'Maria@Example.com',
  cellPhone: '787-555-0100',
  workPhone: '',
  canPickUp: true,
};
const blankGuardian = {
  name: ' ',
  relationship: 'guardian',
  email: '',
  cellPhone: '',
  workPhone: '',
  canPickUp: false,
};
const emergency = { name: 'Rosa Díaz', relationship: 'grandparent', phone: '(787) 555-0199' };
const blankEmergency = { name: '', relationship: 'other', phone: '' };

const contacts = (form: Partial<ContactsForm>) =>
  createStudentContacts({
    schoolId,
    studentId,
    form: { guardians: [], emergency: [], ...form },
    updatedAt: at,
  });

describe('createStudentContacts', () => {
  it('keeps filled-in rows and skips blank ones', () => {
    const made = valueOf(
      contacts({ guardians: [blankGuardian, guardian], emergency: [emergency, blankEmergency] }),
    );
    expect(made).toEqual({
      schoolId,
      studentId,
      guardians: [
        {
          name: 'María Rivera',
          relationship: 'mother',
          email: 'maria@example.com',
          cellPhone: '787-555-0100',
          workPhone: null,
          canPickUp: true,
        },
      ],
      emergency: [{ name: 'Rosa Díaz', relationship: 'grandparent', phone: '(787) 555-0199' }],
      updatedAt: at,
    });
  });

  it('allows no contacts at all', () => {
    expect(valueOf(contacts({})).guardians).toEqual([]);
  });

  it('names the row and field of a mistake', () => {
    expect(contacts({ guardians: [{ ...guardian, name: '' }] })).toEqual({
      ok: false,
      error: { field: 'guardians.0.name', code: 'required' },
    });
    expect(contacts({ guardians: [guardian, { ...guardian, email: 'nope' }] })).toEqual({
      ok: false,
      error: { field: 'guardians.1.email', code: 'invalid_format' },
    });
    expect(contacts({ emergency: [{ ...emergency, phone: '' }] })).toEqual({
      ok: false,
      error: { field: 'emergency.0.phone', code: 'required' },
    });
    expect(contacts({ emergency: [{ ...emergency, phone: 'call me' }] })).toEqual({
      ok: false,
      error: { field: 'emergency.0.phone', code: 'invalid_format' },
    });
    expect(contacts({ emergency: [{ ...emergency, relationship: 'pet' }] })).toEqual({
      ok: false,
      error: { field: 'emergency.0.relationship', code: 'invalid_format' },
    });
  });

  it('needs a way to reach each guardian', () => {
    expect(
      contacts({ guardians: [{ ...guardian, email: '', cellPhone: '', workPhone: '' }] }),
    ).toEqual({ ok: false, error: { field: 'guardians.0.cellPhone', code: 'required' } });
  });

  it('takes at most two guardians and three emergency contacts', () => {
    expect(maxGuardianContacts).toBe(2);
    expect(maxEmergencyContacts).toBe(3);
    expect(contacts({ guardians: [guardian, guardian, guardian] })).toEqual({
      ok: false,
      error: { field: 'guardians', code: 'too_long' },
    });
    expect(contacts({ emergency: [emergency, emergency, emergency, emergency] })).toEqual({
      ok: false,
      error: { field: 'emergency', code: 'too_long' },
    });
  });
});

describe('contactsFromGuardians', () => {
  it('copies the guardians an application named, not yet allowed to pick up until the office confirms', () => {
    const parents: Guardian[] = [
      {
        firstName: 'María',
        middleName: 'Luz',
        lastName: 'Rivera',
        email: 'maria@example.com',
        cellPhone: null,
        workPhone: '787-555-0102',
      },
    ];
    expect(
      contactsFromGuardians({ schoolId, studentId, guardians: parents, updatedAt: at }),
    ).toEqual({
      schoolId,
      studentId,
      guardians: [
        {
          name: 'María Luz Rivera',
          relationship: 'guardian',
          email: 'maria@example.com',
          cellPhone: null,
          workPhone: '787-555-0102',
          canPickUp: false,
        },
      ],
      emergency: [],
      updatedAt: at,
    });
  });
});

describe('pickupList', () => {
  it('lists the guardians who may pick the child up, then the emergency contacts', () => {
    const made = valueOf(
      contacts({
        guardians: [guardian, { ...guardian, name: 'Pedro Rivera', canPickUp: false }],
        emergency: [emergency],
      }),
    );
    expect(pickupList(made)).toEqual({
      pickUp: ['María Rivera'],
      emergency: [{ name: 'Rosa Díaz', relationship: 'grandparent', phone: '(787) 555-0199' }],
    });
  });
});

describe('contactsForFamily', () => {
  it('shows names and pickup, with only the end of each phone and the start of each email', () => {
    const made = valueOf(
      contacts({ guardians: [{ ...guardian, workPhone: '787 555 0123' }], emergency: [emergency] }),
    );
    expect(contactsForFamily(made)).toEqual({
      guardians: [
        {
          name: 'María Rivera',
          relationship: 'mother',
          email: 'm•••@example.com',
          cellPhone: '•••0100',
          workPhone: '•••0123',
          canPickUp: true,
        },
      ],
      emergency: [{ name: 'Rosa Díaz', relationship: 'grandparent', phone: '•••0199' }],
    });
  });
});
