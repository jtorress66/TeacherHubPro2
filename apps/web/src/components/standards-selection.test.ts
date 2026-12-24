import { describe, expect, it } from 'vitest';
import type { StandardsOptions } from '../server/plan-standards-options.ts';
import {
  categoriesWithCodes,
  chooseGrade,
  chooseList,
  chooseSubject,
  chosenOf,
  domainsOf,
  gradesOf,
  listsOf,
  noList,
  subjectsOf,
  withClassGrade,
} from './standards-selection.ts';

const language = ['listening_speaking', 'reading', 'writing'] as const;
const options: StandardsOptions = {
  pr: {
    english: ['K', '1', '7', '10'],
    spanish: ['K', '7'],
    math: ['K', '5'],
    science: ['K', '6', 'intermediate', 'high'],
    social_studies: ['K', '7'],
  },
  cc: {
    math: ['K', '1', '7'],
    ela: ['K', '1', '7'],
    science: ['6', '7'],
    social_studies: ['6', '7'],
  },
  texas: { math: ['K', '7', 'Algebra1', 'Geometry'], ela: ['K', '7', 'English1'] },
  washington: {},
  new_jersey: {},
  montana: { technology: ['K', '7'] },
  courses: {
    texas: { Algebra1: 'Algebra I', Geometry: 'Geometry', English1: 'English I' },
    washington: {},
    new_jersey: {},
    montana: {},
  },
  ownName: 'Religion K-8',
  own: { religion: ['3', '4'], health: ['K'] },
  domains: {
    own: { religion: ['other'], health: ['other'] },
    texas: { math: ['other'], ela: language },
    washington: {},
    new_jersey: {},
    montana: { technology: ['other'] },
    pr: {
      english: language,
      spanish: language,
      math: ['other'],
      science: ['other'],
      social_studies: ['other'],
    },
    cc: { math: ['other'], ela: language, science: ['reading'], social_studies: ['reading'] },
  },
  classGrades: {},
  start: 'cc',
  places: {},
  grade: null,
  described: {},
};

const newStates = ['washington', 'new_jersey', 'montana'] as const;

describe('the plan editor’s standards list choice', () => {
  it('never guesses a subject or grade: the teacher picks what is not known', () => {
    for (const list of ['pr', 'cc'] as const) {
      expect(chooseList(list, options)).toEqual({ list, subject: null, grade: null });
      expect(chosenOf(chooseList(list, options))).toBeNull();
    }
    expect(chooseList('none', options)).toEqual(noList);
    expect(chosenOf(noList)).toBeNull();
  });

  it('opens each list on the subject and grade the plan is about', () => {
    const about: StandardsOptions = {
      ...options,
      places: { pr: { subject: 'spanish', grade: '7' }, cc: { subject: 'math', grade: '1' } },
    };
    expect(chooseList('pr', about)).toEqual({ list: 'pr', subject: 'spanish', grade: '7' });
    expect(chooseList('cc', about)).toEqual({ list: 'cc', subject: 'math', grade: '1' });
    expect(chosenOf(chooseList('pr', about))).toEqual({
      list: 'pr',
      subject: 'spanish',
      grade: '7',
    });
  });

  it('lists a state’s grades, then a subject’s courses once it is chosen', () => {
    const empty = chooseList('texas', options);
    expect(empty).toEqual({ list: 'texas', subject: null, grade: null });
    expect(subjectsOf(empty, options)).toEqual(['math', 'ela']);
    expect(gradesOf(empty, options)).toEqual(['K', '7']);
    const math = chooseSubject(empty, 'math', options);
    expect(gradesOf(math, options)).toEqual(['K', '7', 'Algebra1', 'Geometry']);
    expect(domainsOf(math, options)).toEqual(['other']);
    expect(chosenOf(chooseGrade(math, 'Algebra1', options))).toEqual({
      list: 'texas',
      subject: 'math',
      grade: 'Algebra1',
    });
    // A class in grade 9 could be in any course, so the teacher picks it.
    expect(withClassGrade(math, '9', options)).toMatchObject({ grade: null });
    expect(chooseSubject(chooseGrade(math, 'Algebra1', options), 'ela', options)).toMatchObject({
      subject: 'ela',
      grade: null,
    });
  });

  it('takes the class’s grade until the teacher or the plan says which', () => {
    const empty = chooseList('pr', options);
    expect(withClassGrade(empty, '7', options)).toMatchObject({ subject: null, grade: '7' });
    expect(withClassGrade(empty, null, options)).toBe(empty);
    const chosen = { list: 'pr', subject: 'english', grade: '1' } as const;
    expect(withClassGrade(chosen, '7', options)).toBe(chosen);
    expect(withClassGrade(noList, '7', options)).toBe(noList);
    const math = { list: 'pr', subject: 'math', grade: null } as const;
    expect(withClassGrade(math, '7', options)).toBe(math);
  });

  it('keeps the grade when the new subject has it, and otherwise asks for one', () => {
    const ela7 = chooseSubject({ list: 'cc', subject: 'ela', grade: '7' }, 'science', options);
    expect(ela7).toEqual({ list: 'cc', subject: 'science', grade: '7' });
    const ela1 = chooseSubject({ list: 'cc', subject: 'ela', grade: '1' }, 'science', options);
    expect(ela1).toEqual({ list: 'cc', subject: 'science', grade: null });
  });

  it('moves a middle or high school grade to its school level where the list goes by level', () => {
    const science = (grade: '7' | '10') =>
      chooseSubject({ list: 'pr', subject: 'english', grade }, 'science', options);
    expect(science('7')).toEqual({ list: 'pr', subject: 'science', grade: 'intermediate' });
    expect(science('10')).toEqual({ list: 'pr', subject: 'science', grade: 'high' });
  });

  it('ignores a subject or grade that is not in the chosen list', () => {
    const cc = { list: 'cc', subject: 'math', grade: '1' } as const;
    expect(chooseSubject(cc, 'spanish', options)).toBe(cc);
    expect(chooseGrade(cc, 'intermediate', options)).toBe(cc);
    expect(chooseGrade(cc, '7', options)).toEqual({ list: 'cc', subject: 'math', grade: '7' });
    expect(chooseSubject(noList, 'math', options)).toBe(noList);
    expect(chooseGrade(noList, '1', options)).toBe(noList);
  });

  it('offers the list’s subjects, and only the grades the subject has codes for', () => {
    const empty = chooseList('pr', options);
    expect(subjectsOf(empty, options)).toEqual(Object.keys(options.pr));
    expect(subjectsOf(noList, options)).toEqual([]);
    expect(gradesOf(empty, options)).toEqual(['K', '1', '7', '10', '5', '6']);
    expect(gradesOf({ list: 'pr', subject: 'math', grade: null }, options)).toEqual(['K', '5']);
    expect(gradesOf(noList, options)).toEqual([]);
  });

  it('offers the school’s own list first, only when it has one', () => {
    expect(listsOf(options)).toEqual(['own', 'pr', 'cc', 'texas', ...newStates, 'none']);
    expect(listsOf({ ...options, ownName: null })).toEqual([
      'pr',
      'cc',
      'texas',
      ...newStates,
      'none',
    ]);
  });

  it('works with the school’s own list as with the others', () => {
    const empty = chooseList('own', options);
    expect(empty).toEqual({ list: 'own', subject: null, grade: null });
    expect(subjectsOf(empty, options)).toEqual(['religion', 'health']);
    expect(gradesOf(empty, options)).toEqual(['3', '4', 'K']);
    const religion = chooseSubject(chooseGrade(empty, '4', options), 'religion', options);
    expect(religion).toEqual({ list: 'own', subject: 'religion', grade: '4' });
    expect(domainsOf(religion, options)).toEqual(['other']);
    expect(chooseSubject(religion, 'health', options)).toEqual({
      list: 'own',
      subject: 'health',
      grade: null,
    });
    expect(chooseSubject(religion, 'math', options)).toBe(religion);
    const about = { ...options, places: { own: { subject: 'religion', grade: '3' } } };
    expect(chosenOf(chooseList('own', about))).toMatchObject({ subject: 'religion', grade: '3' });
  });

  it('knows which plan categories a subject uses', () => {
    expect(domainsOf({ list: 'pr', subject: 'math', grade: '5' }, options)).toEqual(['other']);
    expect(domainsOf({ list: 'cc', subject: 'ela', grade: '1' }, options)).toEqual(language);
    expect(domainsOf(chooseList('pr', options), options)).toBeNull();
    expect(domainsOf(noList, options)).toBeNull();
  });

  it('offers "Choose codes" only in the categories the list has codes for', () => {
    // US Common Core Math: every code is under other standards.
    const math = categoriesWithCodes([{ domain: 'other' }, { domain: 'other' }]);
    expect([...math]).toEqual(['other']);
    const ela = categoriesWithCodes([
      { domain: 'reading' },
      { domain: 'listening_speaking' },
      { domain: 'reading' },
    ]);
    expect(ela.has('reading')).toBe(true);
    expect(ela.has('listening_speaking')).toBe(true);
    expect(ela.has('writing')).toBe(false);
  });
});
