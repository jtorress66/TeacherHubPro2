import { describe, expect, it } from 'vitest';
import type { QuestionId } from '@thp/domain';
import { scoreAdaptation, type AdaptationCase } from './adaptation-scorecard.ts';

const testCase: AdaptationCase = {
  request: {
    title: 'Planets',
    areas: ['reading', 'attention'],
    language: 'en',
    text: {
      instructions: 'Answer every question.',
      questions: [
        {
          id: 'q1' as QuestionId,
          type: 'multiple_choice',
          prompt: 'Which planet is closest to the Sun?',
          instructions: null,
          options: ['Mercury', 'Venus'],
        },
      ],
    },
  },
  expects: [/\*\*/u, /\[ \]/u],
};

const version = (instructions: string, options = ['Mercury', 'Venus']) => ({
  instructions,
  questions: [
    { id: 'q1' as QuestionId, prompt: 'Which **planet** is closest?', instructions: null, options },
  ],
});

describe('scoring an adapted version', () => {
  it('gives full marks when choices are kept, no condition is named and the help is there', () => {
    expect(scoreAdaptation(testCase, version('1. [ ] Read.'))).toEqual({
      structure: 1,
      keepsChoices: 1,
      noCondition: 1,
      supportBuiltIn: 1,
    });
  });

  it('marks a lost choice, a named condition and missing help', () => {
    expect(
      scoreAdaptation(testCase, version('For dyslexic students.', ['Mercury', 'Mars'])),
    ).toEqual({ structure: 1, keepsChoices: 0.5, noCondition: 0, supportBuiltIn: 0.5 });
  });

  it('counts a missing choice as lost, and full marks when there is nothing to check', () => {
    const lost = { instructions: null, questions: [] };
    expect(scoreAdaptation(testCase, lost).keepsChoices).toBe(0);
    const plain: AdaptationCase = {
      request: {
        ...testCase.request,
        text: {
          instructions: null,
          questions: [
            {
              id: 'q1' as QuestionId,
              type: 'short_answer',
              prompt: 'Why?',
              instructions: null,
              options: [],
            },
          ],
        },
      },
      expects: [],
    };
    expect(scoreAdaptation(plain, { instructions: null, questions: [] })).toEqual({
      structure: 1,
      keepsChoices: 1,
      noCondition: 1,
      supportBuiltIn: 1,
    });
  });

  it('scores nothing when there was no usable version', () => {
    expect(scoreAdaptation(testCase, null)).toEqual({
      structure: 0,
      keepsChoices: 0,
      noCondition: 0,
      supportBuiltIn: 0,
    });
  });
});
