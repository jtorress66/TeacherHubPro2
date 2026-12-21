import { describe, expect, it } from 'vitest';
import { parseGameAdaptationForm } from './game-adaptation-form.ts';

const form = (entries: readonly (readonly [string, string])[]) => {
  const data = new FormData();
  for (const [key, value] of entries) data.append(key, value);
  return data;
};

describe('the game version approval form', () => {
  it('reads each item in order, with its text and choices, and the chosen students', () => {
    expect(
      parseGameAdaptationForm(
        form([
          ['item', '0'],
          ['text.0', ' Which **planet** is biggest? '],
          ['option.0', ' Mars '],
          ['option.0', 'Jupiter'],
          ['item', '1'],
          ['text.1', 'Mars is the ___ planet.'],
          ['student', 'student-1'],
          ['student', 'student-2'],
        ]),
      ),
    ).toEqual({
      text: {
        items: [
          { index: 0, text: 'Which **planet** is biggest?', options: ['Mars', 'Jupiter'] },
          { index: 1, text: 'Mars is the ___ planet.', options: [] },
        ],
      },
      studentIds: ['student-1', 'student-2'],
    });
  });

  it('reads a missing text as blank and a bad index as none, for the rules to refuse', () => {
    expect(parseGameAdaptationForm(form([['item', 'x']]))).toEqual({
      text: { items: [{ index: -1, text: '', options: [] }] },
      studentIds: [],
    });
  });
});
