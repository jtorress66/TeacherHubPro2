import { describe, expect, it } from 'vitest';
import type { LivePlayerId, LiveSessionId, SchoolId } from '../shared/ids.ts';
import type { LiveAnswer } from './live-player.ts';
import { typedAnswerSummary } from './live-typed-answers.ts';

const typed = (player: string, question: number, text: string, correct: boolean): LiveAnswer => ({
  schoolId: 'school-1' as SchoolId,
  sessionId: 'live-1' as LiveSessionId,
  playerId: player as LivePlayerId,
  question,
  prompt: `Q${String(question)}`,
  choice: -1,
  text,
  value: null,
  correct,
  scored: true,
  ms: 1000,
  points: correct ? 900 : 0,
});

describe('typedAnswerSummary', () => {
  it('groups what students typed per question, most common first, with no names', () => {
    const answers = [
      typed('a', 0, 'Bogotá', true),
      typed('b', 0, 'bogota', true),
      typed('c', 0, 'Lima', false),
      typed('d', 0, 'Caracas', false),
      typed('e', 0, 'lima ', false),
      typed('a', 1, 'Jupitr', false),
    ];
    expect(typedAnswerSummary(answers)).toEqual([
      {
        question: 0,
        prompt: 'Q0',
        answered: 5,
        answers: [
          { text: 'Bogotá', count: 2, correct: true },
          { text: 'Lima', count: 2, correct: false },
          { text: 'Caracas', count: 1, correct: false },
        ],
      },
      {
        question: 1,
        prompt: 'Q1',
        answered: 1,
        answers: [{ text: 'Jupitr', count: 1, correct: false }],
      },
    ]);
    expect(JSON.stringify(typedAnswerSummary(answers))).not.toMatch(/"a"|playerId/u);
  });

  it('leaves out choice, slider and poll answers', () => {
    const choice = { ...typed('a', 2, '', true), choice: 1, text: null };
    expect(typedAnswerSummary([choice])).toEqual([]);
  });
});
