import { describe, expect, it } from 'vitest';
import type { LiveQuestion } from '@thp/domain';
import { liveReadParts } from './live-read-parts.ts';

const words = { true: 'True', false: 'False' };
const question = (changes: Partial<LiveQuestion> = {}): LiveQuestion => ({
  prompt: 'Largest planet?',
  options: ['Mars', 'Jupiter'],
  style: 'choices',
  slider: null,
  picture: null,
  ...changes,
});

describe('what a live question reads aloud', () => {
  it('reads the question, then each answer in the order on screen', () => {
    expect(liveReadParts(question(), words)).toEqual([
      { key: 'question', text: 'Largest planet?' },
      { key: '0', text: 'Mars' },
      { key: '1', text: 'Jupiter' },
    ]);
  });

  it('says true and false as the buttons show them', () => {
    const parts = liveReadParts(
      question({ style: 'true_false', options: ['true', 'false'] }),
      words,
    );
    expect(parts.slice(1).map((part) => part.text)).toEqual(['True', 'False']);
  });

  it('reads only the question when there is nothing to tap', () => {
    expect(liveReadParts(question({ style: 'typed', options: [] }), words)).toHaveLength(1);
  });

  it('pauses at a blank instead of spelling out its underscores', () => {
    const parts = liveReadParts(question({ prompt: 'The ___ is red.', options: [] }), words);
    expect(parts[0]?.text).toBe('The … is red.');
  });
});
