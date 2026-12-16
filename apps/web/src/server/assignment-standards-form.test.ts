import { describe, expect, it } from 'vitest';
import {
  nextStandards,
  questionTags,
  questionTagsProblem,
  standardsProblem,
} from './assignment-standards-form.ts';

const form = (entries: [string, string][]) => {
  const data = new FormData();
  for (const [key, value] of entries) data.append(key, value);
  return data;
};

describe('nextStandards', () => {
  it('adds the typed codes, split by commas or spaces, after the ones already there', () => {
    const data = form([
      ['standards', '4.N.1.1'],
      ['add', ' 4.N.1.2, CCSS.Math.Content.4.NF.A.1  4.N.1.1 '],
    ]);

    expect(nextStandards(data)).toEqual([
      '4.N.1.1',
      '4.N.1.2',
      'CCSS.Math.Content.4.NF.A.1',
      '4.N.1.1',
    ]);
  });

  it('leaves out the code the teacher removed', () => {
    const data = form([
      ['standards', '4.N.1.1'],
      ['standards', '4.N.1.2'],
      ['remove', '4.N.1.1'],
    ]);

    expect(nextStandards(data)).toEqual(['4.N.1.2']);
  });
});

describe('standardsProblem', () => {
  it('names the rule a refused list broke, or none', () => {
    expect(standardsProblem('too_long')).toBe('tooLong');
    expect(standardsProblem('out_of_range')).toBe('tooMany');
    expect(standardsProblem('whatever')).toBeNull();
    expect(standardsProblem(undefined)).toBeNull();
  });
});

describe('questionTags', () => {
  it('reads the ticked and typed codes of every question on the form, none when cleared', () => {
    const data = form([
      ['question', 'q1'],
      ['question', 'q2'],
      ['tag.q1', '4.N.1.1'],
      ['tag.q1', '4.N.1.2'],
      ['typed.q1', ' MY.1, MY.2 '],
      ['typed.q2', ''],
    ]);

    expect(questionTags(data)).toEqual({
      q1: ['4.N.1.1', '4.N.1.2', 'MY.1', 'MY.2'],
      q2: [],
    });
  });
});

describe('questionTagsProblem', () => {
  it('names too many codes, a malformed code, and nothing else', () => {
    expect(questionTagsProblem('out_of_range')).toBe('tooMany');
    expect(questionTagsProblem('invalid_format')).toBe('invalid');
    expect(questionTagsProblem('too_long')).toBe('invalid');
    expect(questionTagsProblem('forbidden')).toBeNull();
    expect(questionTagsProblem(undefined)).toBeNull();
  });
});
