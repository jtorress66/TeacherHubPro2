import { describe, expect, it } from 'vitest';
import { familyCardLimits } from '@thp/domain';
import {
  familyCardEdits,
  familyCardIntent,
  stepRows,
  translationEdits,
} from './family-card-form.ts';

const form = (entries: [string, string][]) => {
  const data = new FormData();
  for (const [name, value] of entries) data.append(name, value);
  return data;
};

describe('the family card form', () => {
  it('reads the card as the teacher sent it, steps in order and minutes as a number', () => {
    expect(
      familyCardEdits(
        form([
          ['title', 'Fractions'],
          ['meaning', 'Comparing them.'],
          ['step', 'Cut a sandwich.'],
          ['step', ''],
          ['step', 'Ask which is bigger.'],
          ['minutes', '15'],
        ]),
      ),
    ).toEqual({
      title: 'Fractions',
      meaning: 'Comparing them.',
      steps: ['Cut a sandwich.', '', 'Ask which is bigger.'],
      minutes: 15,
    });
  });

  it('reads the checked translation of each language the form shows', () => {
    expect(
      translationEdits(
        form([
          ['translationLanguage', 'zh'],
          ['translation.zh.title', '分数'],
          ['translation.zh.meaning', '比较。'],
          ['translation.zh.step', '一'],
          ['translationLanguage', 'xx'],
        ]),
      ),
    ).toEqual([{ language: 'zh', title: '分数', meaning: '比较。', steps: ['一'] }]);
  });

  it('knows which button the teacher pressed, saving by default', () => {
    expect(familyCardIntent(form([['intent', 'share']]))).toBe('share');
    expect(familyCardIntent(form([['intent', 'translate']]))).toBe('translate');
    expect(familyCardIntent(form([['intent', 'stop']]))).toBe('stop');
    expect(familyCardIntent(form([['intent', 'delete']]))).toBe('save');
    expect(familyCardIntent(form([]))).toBe('save');
  });

  it('shows the card’s steps, or what was sent back, with blank rows up to the most allowed', () => {
    expect(stepRows(['One', 'Two'])).toEqual(['One', 'Two', '', '', '']);
    expect(stepRows(['One'], { step: ['Changed', ''] })).toEqual(['Changed', '', '', '', '']);
    expect(stepRows(['One'], { step: 'Only' })).toHaveLength(familyCardLimits.steps.max);
  });
});
