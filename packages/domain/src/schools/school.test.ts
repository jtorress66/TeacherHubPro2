import { describe, expect, it } from 'vitest';
import { type SchoolId } from '../shared/ids.ts';
import { errorOf, valueOf } from '../test-support.ts';
import {
  createSchool,
  setConsentRules,
  setSchoolLogo,
  setSchoolPreview,
  setSpokenAnswers,
  updateSchoolDetails,
} from './school.ts';

const id = 'school-1' as SchoolId;

describe('createSchool', () => {
  it('creates a school with a trimmed name and empty optional fields as null', () => {
    expect(valueOf(createSchool({ id, name: ' My School ', phone: ' ' }))).toEqual({
      id,
      name: 'My School',
      address: null,
      phone: null,
      email: null,
      logoKey: null,
      planFormat: 'classic',
      standardsList: 'common_core',
      features: { ai: true, studentFlags: true },
      consent: { studentLinks: false, aiUse: 'off' },
      preview: true,
      spokenAnswers: false,
    });
  });

  it('keeps the standards list the school chose through other changes, and refuses an unknown one', () => {
    const school = valueOf(createSchool({ id, name: 'A', standardsList: 'puerto_rico' }));
    expect(school.standardsList).toBe('puerto_rico');
    expect(valueOf(updateSchoolDetails(school, { name: 'B' })).standardsList).toBe('puerto_rico');
    expect(errorOf(updateSchoolDetails(school, { name: 'B', standardsList: 'mars' }))).toEqual({
      field: 'standardsList',
      code: 'not_allowed',
    });
  });

  it('keeps the plan print format the school chose, and refuses an unknown one', () => {
    expect(valueOf(createSchool({ id, name: 'A', planFormat: 'simple' })).planFormat).toBe(
      'simple',
    );
    expect(errorOf(createSchool({ id, name: 'A', planFormat: 'fancy' }))).toEqual({
      field: 'planFormat',
      code: 'not_allowed',
    });
  });

  it('changes the plan format with the details, and keeps it when not given', () => {
    const school = valueOf(createSchool({ id, name: 'A', planFormat: 'simple' }));
    expect(valueOf(updateSchoolDetails(school, { name: 'B' })).planFormat).toBe('simple');
    expect(
      valueOf(updateSchoolDetails(school, { name: 'B', planFormat: 'classic' })).planFormat,
    ).toBe('classic');
  });

  it('keeps contact details and normalises the email', () => {
    const school = valueOf(
      createSchool({
        id,
        name: 'Escuela Luz',
        address: 'Calle 1',
        phone: '555-0100',
        email: 'Office@Luz.edu',
        logoKey: 'schools/school-1/logo',
      }),
    );

    expect(school.email).toBe('office@luz.edu');
    expect(school.logoKey).toBe('schools/school-1/logo');
  });

  it('rejects a blank name and a bad email', () => {
    expect(errorOf(createSchool({ id, name: '  ' }))).toEqual({ field: 'name', code: 'required' });
    expect(errorOf(createSchool({ id, name: 'A', email: 'nope' }))).toEqual({
      field: 'email',
      code: 'invalid_format',
    });
  });

  it('rejects an over-long address or phone', () => {
    expect(errorOf(createSchool({ id, name: 'A', address: 'x'.repeat(201) }))).toEqual({
      field: 'address',
      code: 'too_long',
    });
    expect(errorOf(createSchool({ id, name: 'A', phone: '1'.repeat(41) }))).toEqual({
      field: 'phone',
      code: 'too_long',
    });
  });
});

describe('updateSchoolDetails', () => {
  it('replaces the details with validated values and keeps the id', () => {
    const school = valueOf(createSchool({ id, name: 'My School' }));
    expect(
      valueOf(
        updateSchoolDetails(school, { name: 'Escuela Luz', phone: '555', email: 'A@Luz.edu' }),
      ),
    ).toEqual({
      id,
      name: 'Escuela Luz',
      address: null,
      phone: '555',
      email: 'a@luz.edu',
      logoKey: null,
      planFormat: 'classic',
      standardsList: 'common_core',
      features: { ai: true, studentFlags: true },
      consent: { studentLinks: false, aiUse: 'off' },
      preview: true,
      spokenAnswers: false,
    });
  });

  it('keeps the logo when none is given and rejects a blank name', () => {
    const school = valueOf(createSchool({ id, name: 'A', logoKey: 'schools/school-1/logo' }));
    expect(valueOf(updateSchoolDetails(school, { name: 'B' })).logoKey).toBe(
      'schools/school-1/logo',
    );
    expect(errorOf(updateSchoolDetails(school, { name: ' ' }))).toEqual({
      field: 'name',
      code: 'required',
    });
  });
});

describe('setSchoolLogo', () => {
  it('sets and clears the stored logo', () => {
    const school = valueOf(createSchool({ id, name: 'A' }));
    const withLogo = setSchoolLogo(school, 'schools/school-1/logo');

    expect(withLogo.logoKey).toBe('schools/school-1/logo');
    expect(setSchoolLogo(withLogo, null)).toEqual(school);
  });
});

describe('the family consent rules', () => {
  it('are off for a new school, and are kept when the details change', () => {
    const school = setConsentRules(valueOf(createSchool({ id, name: 'Riverside' })), {
      studentLinks: true,
      aiUse: 'opt_in',
    });
    expect(valueOf(createSchool({ id, name: 'New' })).consent).toEqual({
      studentLinks: false,
      aiUse: 'off',
    });
    expect(valueOf(updateSchoolDetails(school, { name: 'Riverside Elementary' })).consent).toEqual({
      studentLinks: true,
      aiUse: 'opt_in',
    });
  });
});

describe('the 2.0 preview', () => {
  it('is on for a new school, turns off and on, and is kept when the details change', () => {
    const school = valueOf(createSchool({ id, name: 'Riverside' }));
    expect(school.preview).toBe(true);
    const off = setSchoolPreview(school, false);
    expect(off.preview).toBe(false);
    expect(valueOf(updateSchoolDetails(off, { name: 'Riverside Elementary' })).preview).toBe(false);
    expect(setSchoolPreview(off, true)).toEqual(school);
  });
});

describe('spoken answers', () => {
  it('are off until whoever runs the school turns them on, and are kept when details change', () => {
    const school = valueOf(createSchool({ id, name: 'Riverside' }));
    expect(school.spokenAnswers).toBe(false);
    const speaking = setSpokenAnswers(school, true);
    expect(speaking.spokenAnswers).toBe(true);
    expect(
      valueOf(updateSchoolDetails(speaking, { name: 'Riverside Elementary' })).spokenAnswers,
    ).toBe(true);
    expect(setSpokenAnswers(speaking, false)).toEqual(school);
  });
});
