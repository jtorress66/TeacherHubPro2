import { describe, expect, it } from 'vitest';
import { errorOf, valueOf } from '../test-support.ts';
import { validateContent, type GameContent, type QuestionItem } from './content.ts';
import { sliderCredit } from './question-types.ts';

const choice: QuestionItem = {
  prompt: 'Largest planet?',
  options: ['Mars', 'Jupiter'],
  answer: 1,
};
const typed: QuestionItem = { type: 'typed', prompt: 'Capital of Peru?', accepted: [' Lima '] };
const slider: QuestionItem = {
  type: 'slider',
  prompt: 'Year of the Grito de Lares?',
  min: 1800,
  max: 1900,
  step: 1,
  answer: 1868,
  margin: 5,
};
const poll: QuestionItem = {
  type: 'poll',
  prompt: 'Which planet would you visit?',
  options: ['Mars', 'Saturn'],
};

const game = (...items: QuestionItem[]): GameContent => ({
  kind: 'questions',
  items: [choice, ...items, choice].map((item, index) => ({
    ...item,
    prompt: `${String(index)}. ${item.prompt}`,
  })),
});

const second = (content: GameContent) =>
  content.kind === 'questions' ? content.items[1] : undefined;

describe('question types', () => {
  it('keeps a typed question’s accepted answers, trimmed', () => {
    expect(second(valueOf(validateContent(game(typed))))).toMatchObject({
      type: 'typed',
      accepted: ['Lima'],
    });
  });

  it('a typed question needs 1 to 6 different accepted answers, matched without accents', () => {
    expect(errorOf(validateContent(game({ ...typed, accepted: [] })))).toEqual({
      field: 'items.1.accepted',
      code: 'too_short',
    });
    const seven = Array.from({ length: 7 }, (_, i) => `Answer ${String(i)}`);
    expect(errorOf(validateContent(game({ ...typed, accepted: seven })))).toMatchObject({
      field: 'items.1.accepted',
      code: 'too_long',
    });
    expect(
      errorOf(validateContent(game({ ...typed, accepted: ['Bogotá', 'bogota'] }))),
    ).toMatchObject({ field: 'items.1.accepted', code: 'duplicate' });
  });

  it('keeps a slider question with its range, step, answer and margin', () => {
    expect(second(valueOf(validateContent(game(slider))))).toEqual({
      ...slider,
      prompt: '1. Year of the Grito de Lares?',
    });
  });

  it('a slider needs min below max, a positive step, an answer on a step, and a margin within the range', () => {
    const refused = (changes: Partial<typeof slider>, field: string) => {
      expect(errorOf(validateContent(game({ ...slider, ...changes })))).toMatchObject({
        field: `items.1.${field}`,
      });
    };
    refused({ max: 1800 }, 'max');
    refused({ step: 0 }, 'step');
    refused({ answer: 1901 }, 'answer');
    refused({ step: 10, answer: 1868 }, 'answer');
    refused({ margin: -1 }, 'margin');
    refused({ margin: 100 }, 'margin');
    refused({ min: 0, max: 1_000_000 }, 'step');
    refused({ min: Number.NaN }, 'min');
  });

  it('a poll needs 2 to 6 different options and has no right answer', () => {
    expect(second(valueOf(validateContent(game(poll))))).toEqual({
      ...poll,
      prompt: '1. Which planet would you visit?',
    });
    expect(errorOf(validateContent(game({ ...poll, options: ['Mars'] })))).toMatchObject({
      field: 'items.1.options',
      code: 'too_short',
    });
  });

  it('a question game needs at least one question with a right answer', () => {
    const polls: GameContent = {
      kind: 'questions',
      items: [1, 2, 3].map((n) => ({ ...poll, prompt: `Poll ${String(n)}` })),
    };
    expect(errorOf(validateContent(polls))).toEqual({ field: 'items', code: 'not_allowed' });
  });

  it('refuses an unknown question type', () => {
    const odd = { ...choice, type: 'essay' } as unknown as QuestionItem;
    expect(errorOf(validateContent(game(odd)))).toMatchObject({
      field: 'items.1.type',
      code: 'invalid_format',
    });
  });
});

describe('sliderCredit', () => {
  it('gives full credit for the exact answer and less the further off, down to half at the margin', () => {
    expect(sliderCredit(1868, 1868, 5)).toBe(1);
    expect(sliderCredit(1870, 1868, 4)).toBe(0.75);
    expect(sliderCredit(1863, 1868, 5)).toBe(0.5);
    expect(sliderCredit(1862, 1868, 5)).toBe(0);
  });

  it('with no margin only the exact answer counts', () => {
    expect(sliderCredit(10, 10, 0)).toBe(1);
    expect(sliderCredit(11, 10, 0)).toBe(0);
  });

  it('gives nothing for a value that is not a number', () => {
    expect(sliderCredit(Number.NaN, 10, 5)).toBe(0);
  });
});
