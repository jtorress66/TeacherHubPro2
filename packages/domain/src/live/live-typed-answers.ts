import { normalisedAnswer } from '../games/item-text.ts';
import type { LiveAnswer } from './live-player.ts';

/** One typed question: what the class typed, grouped, for the teacher to spot mistakes. */
export interface TypedAnswerGroup {
  readonly question: number;
  readonly prompt: string;
  readonly answered: number;
  /** Most common first; answers that differ only in capitals, accents or spaces count as one. */
  readonly answers: readonly {
    readonly text: string;
    readonly count: number;
    readonly correct: boolean;
  }[];
}

/** What students typed in a session, per question, without who typed it. */
export function typedAnswerSummary(answers: readonly LiveAnswer[]): TypedAnswerGroup[] {
  const byQuestion = new Map<number, { prompt: string; typed: LiveAnswer[] }>();
  for (const answer of answers) {
    if (answer.text === null) continue;
    const entry = byQuestion.get(answer.question) ?? { prompt: answer.prompt, typed: [] };
    entry.typed.push(answer);
    byQuestion.set(answer.question, entry);
  }
  return [...byQuestion]
    .sort(([a], [b]) => a - b)
    .map(([question, { prompt, typed }]) => {
      const groups = new Map<string, { text: string; count: number; correct: boolean }>();
      for (const answer of typed) {
        const text = (answer.text ?? '').trim();
        const key = normalisedAnswer(text);
        const group = groups.get(key) ?? { text, count: 0, correct: answer.correct };
        groups.set(key, { ...group, count: group.count + 1 });
      }
      return {
        question,
        prompt,
        answered: typed.length,
        answers: [...groups.values()].sort((a, b) => b.count - a.count),
      };
    });
}
