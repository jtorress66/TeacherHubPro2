import { describe, expect, it } from 'vitest';
import { scoreGameAdaptation, type GameAdaptationCase } from './game-adaptation-scorecard.ts';

const testCase: GameAdaptationCase = {
  request: {
    title: 'Planets',
    areas: ['reading'],
    language: 'en',
    text: {
      kind: 'questions',
      items: [
        { index: 0, text: 'Which planet is closest to the Sun?', options: ['Mercury', 'Venus'] },
      ],
    },
  },
  expects: [/\*\*/u],
};

const version = (text: string, options = ['Mercury', 'Venus']) => ({
  items: [{ index: 0, text, options }],
});

describe('scoring an adapted game', () => {
  it('gives full marks when choices are kept, no condition is named and the help is there', () => {
    expect(scoreGameAdaptation(testCase, version('Which **planet** is nearest?'))).toEqual({
      structure: 1,
      keepsChoices: 1,
      noCondition: 1,
      supportBuiltIn: 1,
    });
  });

  it('marks changed choices, a named condition and missing help', () => {
    expect(
      scoreGameAdaptation(
        testCase,
        version('For dyslexic students: which planet?', ['Mercury', 'Mars']),
      ),
    ).toEqual({ structure: 1, keepsChoices: 0.5, noCondition: 0, supportBuiltIn: 0 });
  });

  it('scores nothing for a reply that could not be used', () => {
    expect(scoreGameAdaptation(testCase, null)).toEqual({
      structure: 0,
      keepsChoices: 0,
      noCondition: 0,
      supportBuiltIn: 0,
    });
  });

  it('counts choices as kept when there are none', () => {
    const plain: GameAdaptationCase = {
      ...testCase,
      request: {
        ...testCase.request,
        text: { kind: 'steps', items: [{ index: 0, text: 'Wake up', options: [] }] },
      },
    };
    expect(
      scoreGameAdaptation(plain, { items: [{ index: 0, text: '**Wake** up', options: [] }] }),
    ).toMatchObject({ keepsChoices: 1, supportBuiltIn: 1 });
  });
});
