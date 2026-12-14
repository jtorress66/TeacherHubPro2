import { describe, expect, it } from 'vitest';
import type { GameContent } from '../content.ts';
import { quizMode, timeAttackMode } from './quiz.ts';

const content: GameContent = {
  kind: 'questions',
  items: [
    { prompt: 'Largest planet?', options: ['Mars', 'Jupiter'], answer: 1 },
    { type: 'typed', prompt: 'Capital of Colombia?', accepted: ['Bogotá'] },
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

const seed = 4;
const view = quizMode.prepare(content, seed);
const at = (prompt: string) => view.questions.findIndex((q) => q.prompt === prompt);

/** Perfect answers, with some changed. */
function answersWith(changes: Readonly<Record<string, unknown>>): unknown[] {
  const answers = [...(quizMode.solve(content, seed) as unknown[])];
  for (const [prompt, value] of Object.entries(changes)) answers[at(prompt)] = value;
  return answers;
}

describe('a quiz with typed, slider and poll questions', () => {
  it('shows each question without its answer', () => {
    expect(view.questions[at('Capital of Colombia?')]).toEqual({
      type: 'typed',
      prompt: 'Capital of Colombia?',
    });
    expect(view.questions[at('Grito de Lares?')]).toEqual({
      type: 'slider',
      prompt: 'Grito de Lares?',
      min: 1800,
      max: 1900,
      step: 1,
    });
    expect(view.questions[at('Favourite planet?')]).toMatchObject({ type: 'poll' });
    expect(JSON.stringify(view)).not.toMatch(/Bogot|1868/u);
  });

  it('scores typed answers without capitals, accents or extra spaces, and leaves polls out', () => {
    const score = quizMode.score(
      content,
      seed,
      answersWith({ 'Capital of Colombia?': ' bogota ' }),
    );
    expect(score).toMatchObject({ score: 3, total: 3 });
    expect(score.results[at('Favourite planet?')]).toBe(true);
  });

  it('counts a slider answer within the margin as right, and beyond it as wrong', () => {
    expect(quizMode.score(content, seed, answersWith({ 'Grito de Lares?': 1872 })).score).toBe(3);
    expect(quizMode.score(content, seed, answersWith({ 'Grito de Lares?': 1873 })).score).toBe(2);
  });

  it('gives part credit to a slider answer that is close, and none to a poll', () => {
    const credit = quizMode.credit(content, seed, answersWith({ 'Grito de Lares?': 1866 }));
    expect(credit[at('Grito de Lares?')]).toBe(0.75);
    expect(credit[at('Largest planet?')]).toBe(1);
    expect(quizMode.counts(content, seed)[at('Favourite planet?')]).toBe(false);
    expect(quizMode.counts(content, seed)[at('Largest planet?')]).toBe(true);
  });

  it('a poll left unanswered is never missed; the review shows what was typed and the answer', () => {
    const answers = answersWith({ 'Capital of Colombia?': 'Lima', 'Favourite planet?': null });
    expect(quizMode.review(content, seed, answers)).toEqual([
      {
        prompt: 'Capital of Colombia?',
        given: { text: 'Lima' },
        right: { text: 'Bogotá' },
        explanation: null,
      },
    ]);
  });

  it('plays the same way against the clock', () => {
    expect(timeAttackMode.score(content, seed, answersWith({})).total).toBe(3);
  });
});
