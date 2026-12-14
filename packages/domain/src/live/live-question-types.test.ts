import { describe, expect, it } from 'vitest';
import type { GameId, SchoolId, UserId } from '../shared/ids.ts';
import { valueOf } from '../test-support.ts';
import type { GameContent } from '../games/content.ts';
import { createGame, type Game } from '../games/game.ts';
import { defaultGameModes } from '../games/mode-registry.ts';
import {
  liveAnswerResult,
  liveExplanation,
  liveMissedItems,
  liveQuestions,
  liveRightAnswer,
} from './live-questions.ts';

const content: GameContent = {
  kind: 'questions',
  items: [
    { prompt: 'Largest planet?', options: ['Mars', 'Jupiter'], answer: 1, explanation: 'Size.' },
    {
      type: 'typed',
      prompt: 'Capital of Colombia?',
      accepted: ['Bogotá'],
      explanation: 'Since 1538.',
    },
    {
      type: 'slider',
      prompt: 'Grito de Lares?',
      min: 1800,
      max: 1900,
      step: 1,
      answer: 1868,
      margin: 4,
    },
    { type: 'poll', prompt: 'Favourite planet?', options: ['Mars', 'Saturn'] },
  ],
};

const game: Game = valueOf(
  createGame(
    {
      id: 'g' as GameId,
      schoolId: 's' as SchoolId,
      teacherId: 't' as UserId,
      title: 'Mixed',
      mode: 'quiz',
      content,
      createdAt: new Date(0),
    },
    defaultGameModes,
  ),
);

const seed = 5;
const shown = liveQuestions(game, 'quiz', seed, defaultGameModes) ?? [];
const at = (prompt: string) => shown.findIndex((q) => q.prompt === prompt);
const result = (prompt: string, response: Parameters<typeof liveAnswerResult>[4]) =>
  liveAnswerResult(game, 'quiz', seed, at(prompt), response, defaultGameModes);

describe('live typed, slider and poll questions', () => {
  it('shows each question in its own style, never with its answer', () => {
    expect(shown[at('Capital of Colombia?')]).toEqual({
      prompt: 'Capital of Colombia?',
      options: [],
      style: 'typed',
      slider: null,
      picture: null,
    });
    expect(shown[at('Grito de Lares?')]).toMatchObject({
      style: 'slider',
      slider: { min: 1800, max: 1900, step: 1 },
    });
    expect(shown[at('Favourite planet?')]).toMatchObject({
      style: 'poll',
      options: expect.arrayContaining(['Mars', 'Saturn']) as unknown,
    });
    expect(JSON.stringify(shown)).not.toMatch(/Bogot|1868/u);
  });

  it('checks a typed answer without capitals or accents, and keeps what was typed', () => {
    expect(result('Capital of Colombia?', { text: '  BOGOTA ' })).toEqual({
      choice: -1,
      text: 'BOGOTA',
      value: null,
      correct: true,
      credit: 1,
      scored: true,
    });
    expect(result('Capital of Colombia?', { text: 'Lima' })).toMatchObject({
      correct: false,
      credit: 0,
    });
  });

  it('gives a close slider answer part of the credit', () => {
    expect(result('Grito de Lares?', { value: 1866 })).toEqual({
      choice: -1,
      text: null,
      value: 1866,
      correct: true,
      credit: 0.75,
      scored: true,
    });
    expect(result('Grito de Lares?', { value: 1890 })).toMatchObject({ correct: false, credit: 0 });
  });

  it('keeps a poll vote but never scores it', () => {
    expect(result('Favourite planet?', { choice: 1 })).toEqual({
      choice: 1,
      text: null,
      value: null,
      correct: false,
      credit: 0,
      scored: false,
    });
  });

  it('refuses an answer of the wrong form for the question', () => {
    expect(result('Capital of Colombia?', { choice: 0 })).toBeNull();
    expect(result('Capital of Colombia?', { text: '   ' })).toBeNull();
    expect(result('Capital of Colombia?', { text: 'x'.repeat(101) })).toBeNull();
    expect(result('Grito de Lares?', { value: 1950 })).toBeNull();
    expect(result('Grito de Lares?', { value: 1866.5 })).toBeNull();
    expect(result('Grito de Lares?', { text: '1868' })).toBeNull();
    expect(result('Favourite planet?', { choice: 2 })).toBeNull();
    expect(result('Largest planet?', { value: 1 })).toBeNull();
  });

  it('names the right answer at the reveal, and none for a poll', () => {
    expect(liveRightAnswer(game, 'quiz', seed, at('Capital of Colombia?'), defaultGameModes)).toBe(
      'Bogotá',
    );
    expect(liveRightAnswer(game, 'quiz', seed, at('Grito de Lares?'), defaultGameModes)).toBe(
      '1868',
    );
    expect(liveRightAnswer(game, 'quiz', seed, at('Favourite planet?'), defaultGameModes)).toBe(
      null,
    );
  });

  it('finds each question’s explanation even when a poll comes before it', () => {
    expect(liveExplanation(game, 'quiz', seed, at('Capital of Colombia?'), defaultGameModes)).toBe(
      'Since 1538.',
    );
    expect(liveExplanation(game, 'quiz', seed, at('Largest planet?'), defaultGameModes)).toBe(
      'Size.',
    );
  });
});

describe('liveMissedItems: what a player can practise after a live game', () => {
  const answer = (prompt: string, correct: boolean) => ({ question: at(prompt), correct });

  it('names the game items asked and not answered right, never a poll, in the game’s order', () => {
    const answers = [answer('Largest planet?', true), answer('Grito de Lares?', false)];
    expect(liveMissedItems(game, 'quiz', seed, shown.length, answers, defaultGameModes)).toEqual([
      1, 2,
    ]);
  });

  it('leaves out questions the game never reached', () => {
    const asked = at('Largest planet?') + 1;
    const missed = liveMissedItems(game, 'quiz', seed, asked, [], defaultGameModes) ?? [];
    expect(
      missed.every((item) =>
        shown.slice(0, asked).some((q) => q.prompt === content.items[item]?.prompt),
      ),
    ).toBe(true);
  });

  it('is empty when every question was right', () => {
    const answers = ['Largest planet?', 'Capital of Colombia?', 'Grito de Lares?'].map((p) =>
      answer(p, true),
    );
    expect(liveMissedItems(game, 'quiz', seed, shown.length, answers, defaultGameModes)).toEqual(
      [],
    );
  });
});
