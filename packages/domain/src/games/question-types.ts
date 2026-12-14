import { ok } from '../shared/result.ts';
import { invalid, type ValidationError } from '../shared/validation.ts';
import type { GamePicture } from './game-picture.ts';
import {
  distinctTexts,
  itemText,
  maxOptions,
  minOptions,
  normalisedAnswer,
  type Checked,
} from './item-text.ts';

/** What every question may carry besides its type's own fields. */
interface QuestionExtras {
  readonly prompt: string;
  readonly picture?: GamePicture;
  /** Why the right answer is right, shown to a student after they answer. */
  readonly explanation?: string;
  /** The standards this item practises (codes the teacher typed). */
  readonly standards?: readonly string[];
}

/** Multiple choice: the original question, so `type` may be left out. */
export interface ChoiceQuestion extends QuestionExtras {
  readonly type?: 'choice';
  readonly options: readonly string[];
  /** The index of the correct option. */
  readonly answer: number;
}

/** The student types the answer; any accepted answer counts, ignoring case and accents. */
export interface TypedQuestion extends QuestionExtras {
  readonly type: 'typed';
  readonly accepted: readonly string[];
}

/** The student drags to a number; close enough (within `margin`) earns part of the points. */
export interface SliderQuestion extends QuestionExtras {
  readonly type: 'slider';
  readonly min: number;
  readonly max: number;
  readonly step: number;
  readonly answer: number;
  readonly margin: number;
}

/** An opinion question: no right answer, never scored. */
export interface PollQuestion extends QuestionExtras {
  readonly type: 'poll';
  readonly options: readonly string[];
}

export type QuestionItem = ChoiceQuestion | TypedQuestion | SliderQuestion | PollQuestion;
export type GameQuestionType = NonNullable<QuestionItem['type']>;

export const gameQuestionTypes = [
  'choice',
  'typed',
  'slider',
  'poll',
] as const satisfies readonly GameQuestionType[];

export const questionTypeOf = (item: QuestionItem): GameQuestionType => item.type ?? 'choice';

/** Whether the question has a right answer (polls do not, so they never count). */
export const isScoredQuestion = (item: QuestionItem): boolean => questionTypeOf(item) !== 'poll';

export const maxAcceptedAnswers = 6;
/** The most positions a slider may have, so it stays usable on a phone. */
export const maxSliderSteps = 1000;

type Body<Q extends QuestionItem> = Omit<Q, keyof QuestionExtras>;

function options(field: string, values: readonly string[]): Checked<string[]> {
  if (values.length < minOptions) return invalid(`${field}.options`, 'too_short');
  if (values.length > maxOptions) return invalid(`${field}.options`, 'too_long');
  return distinctTexts(`${field}.options`, values);
}

const checkChoice = (field: string, item: ChoiceQuestion): Checked<Body<ChoiceQuestion>> => {
  const checked = options(field, item.options);
  if (!checked.ok) return checked;
  if (!Number.isInteger(item.answer) || item.answer < 0 || item.answer >= checked.value.length) {
    return invalid(`${field}.answer`, 'out_of_range');
  }
  return ok({ options: checked.value, answer: item.answer });
};

const checkTyped = (field: string, item: TypedQuestion): Checked<Body<TypedQuestion>> => {
  if (item.accepted.length === 0) return invalid(`${field}.accepted`, 'too_short');
  if (item.accepted.length > maxAcceptedAnswers) return invalid(`${field}.accepted`, 'too_long');
  const accepted = distinctTexts(`${field}.accepted`, item.accepted, normalisedAnswer);
  return accepted.ok ? ok({ type: 'typed', accepted: accepted.value }) : accepted;
};

/** Whether `value` is a whole number of steps above `min` (allowing for decimal rounding). */
const onStep = (value: number, min: number, step: number): boolean => {
  const steps = (value - min) / step;
  return Math.abs(steps - Math.round(steps)) < 1e-9;
};

function checkSlider(field: string, item: SliderQuestion): Checked<Body<SliderQuestion>> {
  const { min, max, step, answer, margin } = item;
  const bad = (name: string, code: ValidationError['code']) => invalid(`${field}.${name}`, code);
  if (!Number.isFinite(min)) return bad('min', 'invalid_format');
  if (!Number.isFinite(max) || max <= min) return bad('max', 'out_of_range');
  if (!Number.isFinite(step) || step <= 0 || (max - min) / step > maxSliderSteps) {
    return bad('step', 'out_of_range');
  }
  if (!Number.isFinite(answer) || answer < min || answer > max || !onStep(answer, min, step)) {
    return bad('answer', 'out_of_range');
  }
  if (!Number.isFinite(margin) || margin < 0 || margin >= max - min) {
    return bad('margin', 'out_of_range');
  }
  return ok({ type: 'slider', min, max, step, answer, margin });
}

const checkPoll = (field: string, item: PollQuestion): Checked<Body<PollQuestion>> => {
  const checked = options(field, item.options);
  return checked.ok ? ok({ type: 'poll', options: checked.value }) : checked;
};

/** Checks a question's prompt and its type's own fields; extras are checked by the caller. */
export function checkQuestion(
  field: string,
  item: QuestionItem,
): Checked<Body<QuestionItem> & { readonly prompt: string }> {
  const prompt = itemText(field, item.prompt);
  if (!prompt.ok) return prompt;
  const body = checkBody(field, item);
  return body.ok ? ok({ prompt: prompt.value, ...body.value }) : body;
}

type OfType<T extends GameQuestionType> = T extends 'choice'
  ? ChoiceQuestion
  : Extract<QuestionItem, { readonly type: T }>;

/** Each type's own rules. A new type is a new entry here. */
const bodyRules: {
  readonly [T in GameQuestionType]: (field: string, item: OfType<T>) => Checked<Body<OfType<T>>>;
} = { choice: checkChoice, typed: checkTyped, slider: checkSlider, poll: checkPoll };

const isGameQuestionType = (value: unknown): value is GameQuestionType =>
  (gameQuestionTypes as readonly unknown[]).includes(value);

function checkBody(field: string, item: QuestionItem): Checked<Body<QuestionItem>> {
  const type: unknown = item.type ?? 'choice';
  if (!isGameQuestionType(type)) return invalid(`${field}.type`, 'invalid_format');
  const rule = bodyRules[type] as (
    field: string,
    item: QuestionItem,
  ) => Checked<Body<QuestionItem>>;
  return rule(field, item);
}

/**
 * How much of a slider question's points a value earns: all for the exact answer, falling to
 * half at the edge of the margin, and none beyond it.
 */
export function sliderCredit(value: number, answer: number, margin: number): number {
  if (!Number.isFinite(value)) return 0;
  const distance = Math.abs(value - answer);
  if (distance === 0) return 1;
  if (distance > margin) return 0;
  return 1 - distance / margin / 2;
}

/** Whether a typed answer matches one the teacher accepts. */
export const matchesTyped = (typed: unknown, accepted: readonly string[]): boolean =>
  typeof typed === 'string' &&
  typed.trim() !== '' &&
  accepted.some((answer) => normalisedAnswer(answer) === normalisedAnswer(typed));

export const isChoiceQuestion = (item: QuestionItem): item is ChoiceQuestion =>
  questionTypeOf(item) === 'choice';

const rightAnswers: {
  readonly [T in GameQuestionType]: (item: OfType<T>) => string | null;
} = {
  choice: (item) => item.options[item.answer] ?? '',
  typed: (item) => item.accepted[0] ?? '',
  slider: (item) => String(item.answer),
  poll: () => null,
};

/** The right answer as text, for explaining it; null for a poll, which has none. */
export const rightAnswerText = (item: QuestionItem): string | null =>
  (rightAnswers[questionTypeOf(item)] as (item: QuestionItem) => string | null)(item);

/** The options a student picks from; none for typed and slider questions. */
export const optionsOf = (item: object): readonly string[] =>
  'options' in item && Array.isArray(item.options) ? (item.options as string[]) : [];
