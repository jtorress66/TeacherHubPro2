import { describe, expect, it } from 'vitest';
import type { QuestionId } from '@thp/domain';
import { scoreStandardSuggestions, type StandardsCase } from './standards-scorecard.ts';

const q1 = 'q1' as QuestionId;
const q2 = 'q2' as QuestionId;
const q3 = 'q3' as QuestionId;
const testCase: StandardsCase = {
  request: {
    title: 'Fractions quiz',
    standards: [
      { code: 'A', description: 'a' },
      { code: 'B', description: 'b' },
    ],
    questions: [q1, q2, q3].map((id) => ({ id, type: 'short_answer', prompt: id, options: [] })),
  },
  expected: { q1: ['A'], q2: ['B'], q3: [] },
};

describe('scoreStandardSuggestions', () => {
  it('scores zero when no usable reply came back', () => {
    expect(scoreStandardSuggestions(testCase, null)).toEqual({
      structure: 0,
      matches: 0,
      precision: 0,
    });
  });

  it('counts questions given an expected code, and suggested codes that were expected', () => {
    expect(
      scoreStandardSuggestions(testCase, [
        { questionId: q1, codes: ['A'] },
        { questionId: q2, codes: ['A'] },
        { questionId: q3, codes: [] },
      ]),
    ).toEqual({ structure: 1, matches: 0.5, precision: 0.5 });
  });

  it('gives full marks when every suggestion is right and nothing is forced', () => {
    expect(
      scoreStandardSuggestions(testCase, [
        { questionId: q1, codes: ['A'] },
        { questionId: q2, codes: ['B'] },
        { questionId: q3, codes: [] },
      ]),
    ).toEqual({ structure: 1, matches: 1, precision: 1 });
  });
});
