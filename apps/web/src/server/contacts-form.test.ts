import { describe, expect, it } from 'vitest';
import { contactsFormFrom } from './contacts-form.ts';

const filled = (entries: Record<string, string>): FormData => {
  const data = new FormData();
  for (const [name, value] of Object.entries(entries)) data.set(name, value);
  return data;
};

describe('contactsFormFrom', () => {
  it('reads two guardian rows and three emergency rows by their place', () => {
    const form = contactsFormFrom(
      filled({
        'guardians.0.name': 'María Zayas',
        'guardians.0.relationship': 'mother',
        'guardians.0.cellPhone': '787-555-0100',
        'guardians.0.canPickUp': 'on',
        'guardians.1.name': 'Pedro Zayas',
        'emergency.2.name': 'Rosa Díaz',
        'emergency.2.phone': '787-555-0199',
      }),
    );
    expect(form.guardians).toHaveLength(2);
    expect(form.guardians[0]).toEqual({
      name: 'María Zayas',
      relationship: 'mother',
      email: '',
      cellPhone: '787-555-0100',
      workPhone: '',
      canPickUp: true,
    });
    expect(form.guardians[1]?.canPickUp).toBe(false);
    expect(form.emergency).toHaveLength(3);
    expect(form.emergency[2]).toEqual({
      name: 'Rosa Díaz',
      relationship: '',
      phone: '787-555-0199',
    });
  });
});
