import { describe, expect, it } from 'vitest';
import type { StandardsOptions } from '../server/plan-standards-options.ts';
import {
  categoriesWithCodes,
  chooseGrade,
  chooseList,
  chooseSubject,
  noList,
} from './standards-selection.ts';

const options: StandardsOptions = {
  pr: {
    english: ['K', '1', '7'],
    spanish: ['K', '7'],
    math: ['K', '5'],
    science: ['K', '7', 'intermediate'],
    social_studies: ['K', '7'],
  },
  cc: {
    math: ['K', '1', '7'],
    ela: ['K', '1', '7'],
    science: ['6', '7'],
    social_studies: ['6', '7'],
  },
  classGrades: {},
  start: 'none',
  places: {},
  grade: null,
};

describe('the plan editor’s standards list choice', () => {
  it('starts with no list, so no "Choose codes" buttons show', () => {
    expect(noList).toEqual({ list: 'none' });
  });

  it('opens the US Common Core list on the class’s grade when it has codes for it', () => {
    // English Language Arts first: it has codes in every category, Math only in "other".
    expect(chooseList('cc', options, '7')).toEqual({ list: 'cc', subject: 'ela', grade: '7' });
    expect(chooseList('cc', options, 'intermediate')).toEqual({
      list: 'cc',
      subject: 'ela',
      grade: 'K',
    });
  });

  it('opens the Puerto Rico list on the class’s grade, or the subject’s first grade', () => {
    expect(chooseList('pr', options, '7')).toEqual({ list: 'pr', subject: 'english', grade: '7' });
    expect(chooseList('pr', options, '')).toEqual({ list: 'pr', subject: 'english', grade: 'K' });
    expect(chooseList('none', options, '7')).toEqual(noList);
  });

  it('opens each list on the subject and grade the plan is about, before the class’s grade', () => {
    const about: StandardsOptions = {
      ...options,
      places: { pr: { subject: 'spanish', grade: '7' }, cc: { subject: 'math', grade: '7' } },
    };
    expect(chooseList('pr', about, '1')).toEqual({ list: 'pr', subject: 'spanish', grade: '7' });
    expect(chooseList('cc', about, '1')).toEqual({ list: 'cc', subject: 'math', grade: '7' });
  });

  it('keeps the grade when the new subject has it, and otherwise moves to the subject’s first grade', () => {
    const ela7 = chooseSubject({ list: 'cc', subject: 'ela', grade: '7' }, 'science', options);
    expect(ela7).toEqual({ list: 'cc', subject: 'science', grade: '7' });
    const ela1 = chooseSubject({ list: 'cc', subject: 'ela', grade: '1' }, 'science', options);
    expect(ela1).toEqual({ list: 'cc', subject: 'science', grade: '6' });
    const pr = chooseSubject({ list: 'pr', subject: 'english', grade: '1' }, 'math', options);
    expect(pr).toEqual({ list: 'pr', subject: 'math', grade: 'K' });
  });

  it('ignores a subject or grade that is not in the chosen list', () => {
    const cc = { list: 'cc', subject: 'math', grade: '1' } as const;
    expect(chooseSubject(cc, 'spanish', options)).toBe(cc);
    expect(chooseGrade(cc, 'intermediate', options)).toBe(cc);
    expect(chooseGrade(cc, '7', options)).toEqual({ list: 'cc', subject: 'math', grade: '7' });
    expect(chooseSubject(noList, 'math', options)).toBe(noList);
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
