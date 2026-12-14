import { describe, expect, it } from 'vitest';
import { maxGameItems } from '@thp/domain';
import { practiceOf, roundFinishInput, roundStartInput, withoutPractice } from './round-input.ts';

describe('round input from the game player', () => {
  it('takes an optional list of game items to practise', () => {
    expect(roundStartInput.parse({ gameId: 'g', practice: [2, 0] })).toEqual({
      gameId: 'g',
      practice: [2, 0],
    });
    expect(roundStartInput.parse({ gameId: 'g' })).toEqual({ gameId: 'g' });
    const finish = { gameId: 'g', mode: 'quiz', seed: 1, answers: [], durationMs: 5 };
    expect(roundFinishInput.parse({ ...finish, practice: [1] })).toMatchObject({ practice: [1] });
  });

  it('refuses an empty list, fractions, negatives or more items than a game holds', () => {
    for (const practice of [
      [],
      [0.5],
      [-1],
      Array.from({ length: maxGameItems + 1 }, (_, i) => i),
    ]) {
      expect(roundStartInput.safeParse({ gameId: 'g', practice }).success).toBe(false);
    }
  });

  it('passes practice on only when it was sent', () => {
    expect(practiceOf({ practice: [3] })).toEqual({ practice: [3] });
    expect(practiceOf({})).toEqual({});
    const finish = { gameId: 'g', mode: 'quiz', seed: 1, answers: [], durationMs: 5 };
    expect(withoutPractice({ ...finish, practice: [3] })).toEqual(finish);
  });
});
