import { describe, expect, it } from 'vitest';
import { standardsOptionsFor } from './plan-standards-options.ts';

describe('standardsOptionsFor', () => {
  it('gives each Puerto Rico subject its grades and levels, and each class the grade the list starts on', () => {
    const options = standardsOptionsFor(
      [
        { id: 'class-7', grade: '7' },
        { id: 'class-k', grade: 'Kínder' },
        { id: 'class-none', grade: null },
      ],
      'common_core',
    );

    expect(options.pr.english).toContain('7');
    expect(options.pr.science).toEqual(['K', '1', '2', '3', '4', '5', '6', 'intermediate', 'high']);
    expect(options.classGrades).toEqual({ 'class-7': '7', 'class-k': 'K' });
  });

  it('starts the “Choose codes” buttons on the school’s list when it is Puerto Rico', () => {
    expect(standardsOptionsFor([], 'puerto_rico').start).toBe('pr');
    expect(standardsOptionsFor([], 'common_core').start).toBe('none');
  });

  it('gives each US Common Core subject only the grades it has codes for', () => {
    const options = standardsOptionsFor([], 'common_core');
    expect(options.cc.math).toEqual([
      'K',
      '1',
      '2',
      '3',
      '4',
      '5',
      '6',
      '7',
      '8',
      '9',
      '10',
      '11',
      '12',
    ]);
    expect(options.cc.ela[0]).toBe('K');
    // Literacy in science and in history starts in grade 6.
    expect(options.cc.science).toEqual(['6', '7', '8', '9', '10', '11', '12']);
    expect(options.cc.social_studies).toEqual(['6', '7', '8', '9', '10', '11', '12']);
  });
});
