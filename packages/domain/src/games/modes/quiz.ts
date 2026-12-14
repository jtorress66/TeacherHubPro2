import type { ContentOf } from '../content.ts';
import type { GamePicture } from '../game-picture.ts';
import {
  defineMode,
  explanationsOf,
  listOf,
  typedAt,
  type PreparedRound,
  type ReviewAnswer,
  type ReviewItem,
  type RoundScore,
} from '../game-mode.ts';
import {
  matchesTyped,
  questionTypeOf,
  sliderCredit,
  type ChoiceQuestion,
  type GameQuestionType,
  type PollQuestion,
  type QuestionItem,
  type SliderQuestion,
  type TypedQuestion,
} from '../question-types.ts';
import { shuffle, shuffledWithOrder, type Random } from '../random.ts';

interface Shown {
  readonly prompt: string;
  readonly picture?: GamePicture;
}

/** A question as the player sees it: never its answer. Choice questions leave `type` out. */
export type ShownQuestion =
  | (Shown & { readonly type?: 'choice'; readonly options: readonly string[] })
  | (Shown & { readonly type: 'typed' })
  | (Shown & {
      readonly type: 'slider';
      readonly min: number;
      readonly max: number;
      readonly step: number;
    })
  | (Shown & { readonly type: 'poll'; readonly options: readonly string[] });

/** The answer key of one shown question. */
export type QuestionKey =
  | { readonly type: 'choice'; readonly answer: number; readonly options: readonly string[] }
  | { readonly type: 'typed'; readonly accepted: readonly string[] }
  | { readonly type: 'slider'; readonly answer: number; readonly margin: number }
  | { readonly type: 'poll'; readonly options: readonly string[] };

export interface QuizView {
  readonly mode: 'quiz';
  readonly questions: readonly ShownQuestion[];
}

export interface TimeAttackView {
  readonly mode: 'time_attack';
  readonly questions: readonly ShownQuestion[];
  readonly seconds: number;
}

/** Answer as many as you can before the clock runs out. */
export const timeAttackSeconds = 60;

/** How one question type is shown, solved, checked and reviewed. A new type is a new entry. */
interface TypeRound<Q extends QuestionItem, K extends QuestionKey> {
  /** Whether the type counts toward the score (a poll has no right answer, so it does not). */
  readonly counts: boolean;
  show(item: Q, random: Random): { readonly shown: ShownQuestion; readonly key: K };
  /** A perfect answer. */
  solve(key: K): unknown;
  /** Whether the answer is right; polls count every answer and are left out of the score. */
  right(key: K, given: unknown): boolean;
  /** How much of the points the answer earns, from 0 to 1. */
  credit?(key: K, given: unknown): number;
  given(key: K, answers: unknown, index: number): ReviewAnswer | null;
  rightAnswer(key: K): ReviewAnswer;
}

const chosenText = (options: readonly string[], given: unknown): ReviewAnswer | null =>
  typeof given === 'number' && options[given] !== undefined ? { text: options[given] } : null;

/** Options in a shuffled order, and where each original one went. */
function shuffled(options: readonly string[], random: Random) {
  const order = shuffle(
    options.map((_, index) => index),
    random,
  );
  return { options: order.map((index) => options[index] ?? ''), order };
}

const choiceRound: TypeRound<ChoiceQuestion, Extract<QuestionKey, { type: 'choice' }>> = {
  counts: true,
  show(item, random) {
    const { options, order } = shuffled(item.options, random);
    return {
      shown: { prompt: item.prompt, options },
      key: { type: 'choice', answer: order.indexOf(item.answer), options },
    };
  },
  solve: (key) => key.answer,
  right: (key, given) => given === key.answer,
  given: (key, answers, index) => chosenText(key.options, listOf(answers)[index]),
  rightAnswer: (key) => ({ text: key.options[key.answer] ?? '' }),
};

const typedRound: TypeRound<TypedQuestion, Extract<QuestionKey, { type: 'typed' }>> = {
  counts: true,
  show: (item) => ({
    shown: { type: 'typed', prompt: item.prompt },
    key: { type: 'typed', accepted: item.accepted },
  }),
  solve: (key) => key.accepted[0] ?? '',
  right: (key, given) => matchesTyped(given, key.accepted),
  given: (_, answers, index) => typedAt(answers, index),
  rightAnswer: (key) => ({ text: key.accepted[0] ?? '' }),
};

const sliderRound: TypeRound<SliderQuestion, Extract<QuestionKey, { type: 'slider' }>> = {
  counts: true,
  show: (item) => ({
    shown: { type: 'slider', prompt: item.prompt, min: item.min, max: item.max, step: item.step },
    key: { type: 'slider', answer: item.answer, margin: item.margin },
  }),
  solve: (key) => key.answer,
  right: (key, given) =>
    typeof given === 'number' && sliderCredit(given, key.answer, key.margin) > 0,
  credit: (key, given) =>
    typeof given === 'number' ? sliderCredit(given, key.answer, key.margin) : 0,
  given(_, answers, index) {
    const value = listOf(answers)[index];
    return typeof value === 'number' && Number.isFinite(value) ? { text: String(value) } : null;
  },
  rightAnswer: (key) => ({ text: String(key.answer) }),
};

const pollRound: TypeRound<PollQuestion, Extract<QuestionKey, { type: 'poll' }>> = {
  counts: false,
  show(item, random) {
    const { options } = shuffled(item.options, random);
    return {
      shown: { type: 'poll', prompt: item.prompt, options },
      key: { type: 'poll', options },
    };
  },
  solve: () => 0,
  right: () => true,
  given: (key, answers, index) => chosenText(key.options, listOf(answers)[index]),
  rightAnswer: () => ({ text: '' }),
};

const typeRounds: Readonly<Record<GameQuestionType, TypeRound<never, never>>> = {
  choice: choiceRound as TypeRound<never, never>,
  typed: typedRound as TypeRound<never, never>,
  slider: sliderRound as TypeRound<never, never>,
  poll: pollRound as TypeRound<never, never>,
};

/** The round code of a question type, loosely typed for use with any item or key. */
const roundOf = (type: GameQuestionType) =>
  typeRounds[type] as unknown as TypeRound<QuestionItem, QuestionKey>;

/** Shuffles the questions and each one's options; the key holds each right answer. */
function questionRound(
  content: ContentOf<'questions'>,
  random: Random,
): PreparedRound<readonly ShownQuestion[], readonly QuestionKey[]> {
  const { order, items } = shuffledWithOrder(content.items, random);
  const shown = items.map((item) => {
    const { shown: question, key } = roundOf(questionTypeOf(item)).show(item, random);
    return {
      question: item.picture === undefined ? question : { ...question, picture: item.picture },
      key,
    };
  });
  return {
    view: shown.map((s) => s.question),
    key: shown.map((s) => s.key),
    explanations: explanationsOf(items),
    order,
  };
}

/** One result per question; polls are always "right" but never count toward the score. */
function scoreQuestions(key: readonly QuestionKey[], answers: unknown): RoundScore {
  const given = listOf(answers);
  const results = key.map((k, index) => roundOf(k.type).right(k, given[index]));
  const counted = key.flatMap((k, index) => (roundOf(k.type).counts ? [results[index]] : []));
  return {
    score: counted.filter(Boolean).length,
    total: counted.length,
    results,
  };
}

/** Each question with what was given (if anything) and the right answer. */
function reviewQuestions<V extends { readonly questions: readonly ShownQuestion[] }>(
  round: PreparedRound<V, readonly QuestionKey[]>,
  answers: unknown,
): ReviewItem[] {
  return round.view.questions.map((question, index) => {
    const key = round.key[index] ?? { type: 'poll', options: [] };
    const type = roundOf(key.type);
    return {
      prompt: question.prompt,
      given: type.given(key, answers, index),
      right: type.rightAnswer(key),
      explanation: round.explanations?.[index] ?? null,
    };
  });
}

const solveQuestions = (key: readonly QuestionKey[]) => key.map((k) => roundOf(k.type).solve(k));

function creditQuestions(key: readonly QuestionKey[], answers: unknown): number[] {
  const given = listOf(answers);
  return key.map((k, index) => {
    const type = roundOf(k.type);
    if (!type.counts) return 0;
    if (type.credit !== undefined) return type.credit(k, given[index]);
    return type.right(k, given[index]) ? 1 : 0;
  });
}

const countQuestions = (key: readonly QuestionKey[]) => key.map((k) => roundOf(k.type).counts);

export const quizMode = defineMode({
  id: 'quiz',
  kind: 'questions',
  practises: true,
  prepare(content, random) {
    const round = questionRound(content, random);
    const view: QuizView = { mode: 'quiz', questions: round.view };
    return { ...round, view };
  },
  solve: solveQuestions,
  score: scoreQuestions,
  review: reviewQuestions,
  credit: creditQuestions,
  counts: countQuestions,
});

/** A quiz against the clock: unanswered questions when time runs out score as wrong. */
export const timeAttackMode = defineMode({
  id: 'time_attack',
  kind: 'questions',
  practises: true,
  prepare(content, random) {
    const round = questionRound(content, random);
    const view: TimeAttackView = {
      mode: 'time_attack',
      questions: round.view,
      seconds: timeAttackSeconds,
    };
    return { ...round, view };
  },
  solve: solveQuestions,
  score: scoreQuestions,
  review: reviewQuestions,
  credit: creditQuestions,
  counts: countQuestions,
});
