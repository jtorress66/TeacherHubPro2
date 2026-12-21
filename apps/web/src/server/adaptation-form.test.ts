import { describe, expect, it } from 'vitest';
import { parseAdaptationForm } from './adaptation-form.ts';

const form = (entries: [string, string][]) => {
  const data = new FormData();
  for (const [name, value] of entries) data.append(name, value);
  return data;
};

describe('the adapted-version approval form', () => {
  it('reads the edited wording in question order, and the chosen students', () => {
    expect(
      parseAdaptationForm(
        form([
          ['instructions', ' 1. [ ] Read. '],
          ['question', 'q1'],
          ['question', 'q3'],
          ['prompt.q1', 'Which **planet**?'],
          ['instructions.q1', 'Pick one.'],
          ['option.q1', 'Mercury'],
          ['option.q1', 'Venus'],
          ['prompt.q3', 'Why day and night?'],
          ['instructions.q3', '  '],
          ['student', 'ana'],
          ['student', 'cy'],
        ]),
      ),
    ).toEqual({
      text: {
        instructions: '1. [ ] Read.',
        questions: [
          {
            id: 'q1',
            prompt: 'Which **planet**?',
            instructions: 'Pick one.',
            options: ['Mercury', 'Venus'],
          },
          { id: 'q3', prompt: 'Why day and night?', instructions: null, options: [] },
        ],
      },
      studentIds: ['ana', 'cy'],
    });
  });

  it('treats empty instructions as none', () => {
    expect(parseAdaptationForm(form([['instructions', '']])).text.instructions).toBeNull();
  });
});
