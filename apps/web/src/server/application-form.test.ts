import { describe, expect, it } from 'vitest';
import { createTranslator } from '@thp/i18n';
import { applicationErrors, applicationFormFrom } from './application-form.ts';

const filled = (entries: Record<string, string>): FormData => {
  const data = new FormData();
  for (const [name, value] of Object.entries(entries)) data.set(name, value);
  return data;
};

describe('applicationFormFrom', () => {
  it('reads every field, each student by its place, and the consent box', () => {
    const form = applicationFormFrom(
      filled({
        'guardian1.firstName': 'María',
        'guardian1.email': 'maria@example.com',
        'address.city': 'San Juan',
        'students.0.firstName': 'Luna',
        'students.0.grade': 'PK',
        'students.1.firstName': 'Sol',
        heardFrom: 'friend',
        consent: 'on',
      }),
    );
    expect(form.guardian1.firstName).toBe('María');
    expect(form.guardian1.lastName).toBe('');
    expect(form.guardian2.email).toBe('');
    expect(form.address.city).toBe('San Juan');
    expect(form.students.map((s) => [s.firstName, s.grade])).toEqual([
      ['Luna', 'PK'],
      ['Sol', ''],
    ]);
    expect(form.heardFrom).toBe('friend');
    expect(form.consent).toBe(true);
  });

  it('reads an unticked box as no consent, and at most five students', () => {
    const entries: Record<string, string> = {};
    for (let i = 0; i < 7; i += 1) entries[`students.${String(i)}.firstName`] = `Kid ${String(i)}`;
    const form = applicationFormFrom(filled(entries));
    expect(form.consent).toBe(false);
    expect(form.students).toHaveLength(5);
  });
});

describe('applicationErrors', () => {
  const t = createTranslator('en');

  it('explains mismatched emails and choices the school does not offer', () => {
    expect(
      applicationErrors({ field: 'guardian1.emailConfirm', code: 'not_allowed' }, 'en'),
    ).toEqual({ 'guardian1.emailConfirm': t('admissions.emailMismatch') });
    expect(applicationErrors({ field: 'students.1.grade', code: 'not_allowed' }, 'en')).toEqual({
      'students.1.grade': t('admissions.notOffered'),
    });
    expect(applicationErrors({ code: 'rate_limited' }, 'en')).toEqual({
      form: t('admissions.tooMany'),
    });
  });

  it('uses the usual message for anything else, under the field’s own name', () => {
    const errors = applicationErrors({ field: 'address.city', code: 'required' }, 'en');
    expect(Object.keys(errors)).toEqual(['address.city']);
  });
});
