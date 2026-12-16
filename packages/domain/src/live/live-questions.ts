import type { GamePicture } from '../games/game-picture.ts';
import { playableModes, type Game } from '../games/game.ts';
import type { GameModeId, GameModeRegistry, RoundView } from '../games/mode-registry.ts';
import type { ShownQuestion } from '../games/modes/quiz.ts';

export type LiveStyle = 'choices' | 'true_false' | 'typed' | 'slider' | 'poll';

/** One question as everyone sees it during a live session: never the answer. */
export interface LiveQuestion {
  readonly prompt: string;
  /** What to tap; empty for typed and slider questions. */
  readonly options: readonly string[];
  /** `true_false` options are the words "true" and "false", translated on screen. */
  readonly style: LiveStyle;
  /** The slider's range, for slider questions only. */
  readonly slider: { readonly min: number; readonly max: number; readonly step: number } | null;
  readonly picture: GamePicture | null;
}

/** What a player sends: a tapped option, a typed answer or a slider's number. */
export type LiveResponse =
  { readonly choice: number } | { readonly text: string } | { readonly value: number };

/** A checked answer, as it is stored. */
export interface LiveAnswerResult {
  /** The tapped option; -1 when the question is typed or a slider. */
  readonly choice: number;
  readonly text: string | null;
  readonly value: number | null;
  readonly correct: boolean;
  /** How much of the points it earns, from 0 to 1. */
  readonly credit: number;
  /** False for a poll, which has no right answer. */
  readonly scored: boolean;
}

export const maxTypedAnswerLength = 100;

type Given = Pick<LiveAnswerResult, 'choice' | 'text' | 'value'>;

/** How each style reads a response; null when it is the wrong form or out of range. */
const readers: Readonly<Record<LiveStyle, (q: LiveQuestion, r: LiveResponse) => Given | null>> = {
  choices: (q, r) => chosen(q, r),
  true_false: (q, r) => chosen(q, r),
  poll: (q, r) => chosen(q, r),
  typed(_, r) {
    if (!('text' in r) || typeof r.text !== 'string') return null;
    const text = r.text.trim();
    if (text === '' || text.length > maxTypedAnswerLength) return null;
    return { choice: -1, text, value: null };
  },
  slider(q, r) {
    if (!('value' in r) || q.slider === null) return null;
    const { min, max, step } = q.slider;
    const v = r.value;
    if (!Number.isFinite(v) || v < min || v > max) return null;
    const steps = (v - min) / step;
    return Math.abs(steps - Math.round(steps)) < 1e-9 ? { choice: -1, text: null, value: v } : null;
  },
};

function chosen(q: LiveQuestion, r: LiveResponse): Given | null {
  if (!('choice' in r)) return null;
  const { choice } = r;
  if (!Number.isInteger(choice) || choice < 0 || choice >= q.options.length) return null;
  return { choice, text: null, value: null };
}

/** The answer a question mode's own scoring expects for what was given. */
const given = (g: Given): unknown => g.text ?? g.value ?? g.choice;

/** How a quiz's shown question looks live. A new question type is a new entry. */
const quizStyles: {
  readonly [T in NonNullable<ShownQuestion['type']>]: (
    q: Extract<ShownQuestion, { type?: T }>,
  ) => Pick<LiveQuestion, 'options' | 'style' | 'slider'>;
} = {
  choice: (q) => ({ options: q.options, style: 'choices', slider: null }),
  typed: () => ({ options: [], style: 'typed', slider: null }),
  slider: (q) => ({
    options: [],
    style: 'slider',
    slider: { min: q.min, max: q.max, step: q.step },
  }),
  poll: (q) => ({ options: q.options, style: 'poll', slider: null }),
};

const quizStyle = (q: ShownQuestion) =>
  (quizStyles[q.type ?? 'choice'] as (q: ShownQuestion) => ReturnType<typeof quizStyles.choice>)(q);

/** How a question mode's round becomes live questions, and how an answer is put to it. */
interface LiveFormat {
  readonly questions: (view: RoundView) => LiveQuestion[];
  /** The answer the mode's own scoring expects. */
  readonly answerFor: (given: Given) => unknown;
}

const quizFormat: LiveFormat = {
  questions: (view) =>
    'questions' in view
      ? view.questions.map((q) => ({
          prompt: q.prompt,
          ...quizStyle(q),
          picture: q.picture ?? null,
        }))
      : [],
  answerFor: given,
};

const trueFalseFormat: LiveFormat = {
  questions: (view) =>
    'statements' in view
      ? view.statements.map((statement, index) => ({
          prompt: statement,
          options: ['true', 'false'],
          style: 'true_false',
          slider: null,
          picture: view.pictures[index] ?? null,
        }))
      : [],
  answerFor: (g) => g.choice === 0,
};

/** Sort into groups, live: each item is a question whose options are the groups. */
const sortFormat: LiveFormat = {
  questions: (view) =>
    view.mode === 'drag_drop'
      ? view.items.map((item) => ({
          prompt: item,
          options: view.groups,
          style: 'choices',
          slider: null,
          picture: null,
        }))
      : [],
  answerFor: (g) => g.choice,
};

/** The modes that can run live, one question at a time. A new one is a new entry. */
const liveFormats: Partial<Readonly<Record<GameModeId, LiveFormat>>> = {
  quiz: quizFormat,
  true_false: trueFalseFormat,
  drag_drop: sortFormat,
};

/** Whether a mode can run live at all (the game's content decides the rest). */
export const runsLive = (modeId: string): boolean =>
  liveFormats[modeId as GameModeId] !== undefined;

/** The modes this game can be played live in. */
export const liveModes = (game: Game, modes: GameModeRegistry): GameModeId[] =>
  playableModes(game, modes)
    .map((mode) => mode.id)
    .filter(runsLive);

function liveRound(game: Game, modeId: string, modes: GameModeRegistry) {
  const format = liveFormats[modeId as GameModeId];
  const mode = playableModes(game, modes).find((m) => m.id === modeId);
  return format === undefined || mode === undefined ? null : { format, mode };
}

/** The session's questions, in the order the seed gives; null when the mode cannot run live. */
export function liveQuestions(
  game: Game,
  modeId: string,
  seed: number,
  modes: GameModeRegistry,
): LiveQuestion[] | null {
  const round = liveRound(game, modeId, modes);
  return round === null ? null : round.format.questions(round.mode.prepare(game.content, seed));
}

/** An answer checked by the mode's own rules; null when it does not fit the question. */
export function liveAnswerResult(
  game: Game,
  modeId: string,
  seed: number,
  question: number,
  response: LiveResponse,
  modes: GameModeRegistry,
): LiveAnswerResult | null {
  const round = liveRound(game, modeId, modes);
  if (round === null) return null;
  const shown = round.format.questions(round.mode.prepare(game.content, seed))[question];
  if (shown === undefined) return null;
  const read = readers[shown.style](shown, response);
  if (read === null) return null;
  const answers: unknown[] = [];
  answers[question] = round.format.answerFor(read);
  const scored = round.mode.counts(game.content, seed)[question] ?? true;
  const right = round.mode.score(game.content, seed, answers).results[question] === true;
  const credit = round.mode.credit(game.content, seed, answers)[question] ?? 0;
  return {
    ...read,
    correct: scored && right,
    credit: scored ? credit : 0,
    scored,
  };
}

/** Whether a tapped choice answers the question, by the mode's own rules. */
export function isCorrectLiveAnswer(
  game: Game,
  modeId: string,
  seed: number,
  question: number,
  choice: number,
  modes: GameModeRegistry,
): boolean {
  return liveAnswerResult(game, modeId, seed, question, { choice }, modes)?.correct === true;
}

const reviewOf = (game: Game, modeId: string, seed: number, modes: GameModeRegistry) => {
  const round = liveRound(game, modeId, modes);
  return round === null ? null : { round, items: round.mode.reviewAll(game.content, seed, []) };
};

/** The right answer as text, shown at the reveal; null for a poll or an unknown question. */
export function liveRightAnswer(
  game: Game,
  modeId: string,
  seed: number,
  question: number,
  modes: GameModeRegistry,
): string | null {
  const review = reviewOf(game, modeId, seed, modes);
  const item = review?.items[question];
  if (review === null || item === undefined) return null;
  if (review.round.mode.counts(game.content, seed)[question] === false) return null;
  return 'text' in item.right ? item.right.text : String(item.right.truth);
}

/** The explanation of the question on screen, shown with the answer at the reveal; else null. */
export function liveExplanation(
  game: Game,
  modeId: string,
  seed: number,
  question: number,
  modes: GameModeRegistry,
): string | null {
  return reviewOf(game, modeId, seed, modes)?.items[question]?.explanation ?? null;
}

/**
 * The game items a player can practise after a live game: those asked (the first `asked`
 * questions) and not answered right, smallest first; polls are never missed. Null when the mode
 * has no practice.
 */
export function liveMissedItems(
  game: Game,
  modeId: string,
  seed: number,
  asked: number,
  answers: readonly { readonly question: number; readonly correct: boolean }[],
  modes: GameModeRegistry,
): number[] | null {
  const round = liveRound(game, modeId, modes);
  const order = round?.mode.order(game.content, seed) ?? null;
  if (round === null || order === null) return null;
  const counts = round.mode.counts(game.content, seed);
  const right = new Set(answers.filter((a) => a.correct).map((a) => a.question));
  const missed = order.flatMap((item, place) =>
    place < asked && counts[place] !== false && !right.has(place) ? [item] : [],
  );
  return [...new Set(missed)].sort((a, b) => a - b);
}
