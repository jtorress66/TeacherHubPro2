import type { ActivityKind, SlideActivity } from '../presentations/slide-activity.ts';
import type { LessonParticipantId, LessonSessionId, SchoolId, StudentId } from '../shared/ids.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, requiredText, type ValidationError } from '../shared/validation.ts';

/** A roster student who joined a lesson by tapping their name. */
export interface LessonParticipant {
  readonly id: LessonParticipantId;
  readonly schoolId: SchoolId;
  readonly sessionId: LessonSessionId;
  readonly studentId: StudentId;
  /** First names only, and on the big screen only when the teacher turns names on. */
  readonly firstName: string;
  /** Lets the same device reconnect; only its hash is stored. */
  readonly tokenHash: string;
  readonly joinedAt: Date;
  readonly removedAt: Date | null;
}

export type LessonParticipantInput = Omit<LessonParticipant, 'removedAt'>;

export function joinLesson(
  input: LessonParticipantInput,
): Result<LessonParticipant, ValidationError> {
  const firstName = requiredText('firstName', input.firstName);
  return firstName.ok ? ok({ ...input, firstName: firstName.value, removedAt: null }) : firstName;
}

export const removeParticipant = (
  participant: LessonParticipant,
  now: Date,
): LessonParticipant => ({ ...participant, removedAt: participant.removedAt ?? now });

/** A drawing is strokes of x,y pairs on a 1000 by 1000 board, saved as numbers, not a picture. */
export const drawingBoardSize = 1000;
export const maxDrawingStrokes = 100;
export const maxDrawingPoints = 1000;
export const maxWordLength = 40;
export const maxOpenAnswerLength = 500;
export const selfCheckRatings = [1, 2, 3, 4] as const;

export type ResponseAnswer =
  | { readonly kind: 'choice'; readonly choice: number }
  | { readonly kind: 'text'; readonly text: string }
  | { readonly kind: 'drawing'; readonly strokes: readonly (readonly number[])[] }
  | { readonly kind: 'rating'; readonly rating: number };

/** What a student's device sent; which field counts depends on the activity. */
export interface LessonAnswerInput {
  readonly choice?: number;
  readonly text?: string;
  readonly strokes?: readonly (readonly number[])[];
  readonly rating?: number;
}

/** One student's answer to one slide; answering again replaces it while answers are open. */
export interface LessonResponse {
  readonly schoolId: SchoolId;
  readonly sessionId: LessonSessionId;
  readonly participantId: LessonParticipantId;
  readonly slide: number;
  readonly answer: ResponseAnswer;
  /** Hidden by the teacher: never on the big screen or students' devices. */
  readonly hidden: boolean;
  readonly answeredAt: Date;
}

export type SlideResults =
  | {
      readonly kind: 'choices';
      readonly total: number;
      readonly counts: readonly number[];
      /** A quick check's right choice; null for a poll. */
      readonly answer: number | null;
    }
  | {
      readonly kind: 'words';
      readonly total: number;
      readonly words: readonly { readonly word: string; readonly count: number }[];
    }
  | {
      readonly kind: 'texts';
      readonly total: number;
      readonly answers: readonly {
        readonly participantId: LessonParticipantId;
        readonly text: string;
        readonly hidden: boolean;
      }[];
    }
  | {
      readonly kind: 'drawings';
      readonly total: number;
      readonly drawings: readonly {
        readonly participantId: LessonParticipantId;
        readonly strokes: readonly (readonly number[])[];
        readonly hidden: boolean;
      }[];
    }
  | { readonly kind: 'ratings'; readonly total: number; readonly counts: readonly number[] };

type Checked = Result<ResponseAnswer, ValidationError>;

interface ResponseRule {
  readonly check: (activity: SlideActivity, input: LessonAnswerInput) => Checked;
  readonly results: (
    activity: SlideActivity,
    responses: readonly LessonResponse[],
    withHidden: boolean,
  ) => SlideResults;
}

const optionCount = (activity: SlideActivity): number =>
  'options' in activity ? activity.options.length : 0;

const choiceRule: ResponseRule = {
  check: (activity, { choice }) =>
    choice !== undefined &&
    Number.isInteger(choice) &&
    choice >= 0 &&
    choice < optionCount(activity)
      ? ok({ kind: 'choice', choice })
      : invalid('choice', 'out_of_range'),
  results: (activity, responses) => {
    const counts = Array.from({ length: optionCount(activity) }, () => 0);
    let total = 0;
    for (const { answer } of responses) {
      if (answer.kind !== 'choice' || answer.choice >= counts.length) continue;
      counts[answer.choice] = (counts[answer.choice] ?? 0) + 1;
      total += 1;
    }
    const answer = activity.kind === 'quick_check' ? activity.answer : null;
    return { kind: 'choices', total, counts, answer };
  },
};

const textOf = (input: LessonAnswerInput, maxLength: number): Checked => {
  const text = requiredText('text', input.text ?? '', maxLength);
  return text.ok ? ok({ kind: 'text', text: text.value }) : text;
};

const textsOf = (responses: readonly LessonResponse[]) =>
  responses.flatMap((r) =>
    r.answer.kind === 'text'
      ? [{ participantId: r.participantId, text: r.answer.text, hidden: r.hidden }]
      : [],
  );

const wordCloudRule: ResponseRule = {
  check: (_activity, input) => textOf(input, maxWordLength),
  results: (_activity, responses) => {
    const answers = textsOf(responses);
    const words = new Map<string, { word: string; count: number }>();
    for (const { text, hidden } of answers) {
      if (hidden) continue;
      const key = text.toLocaleLowerCase();
      const found = words.get(key);
      words.set(key, { word: found?.word ?? text, count: (found?.count ?? 0) + 1 });
    }
    return {
      kind: 'words',
      total: answers.length,
      words: [...words.values()].sort((a, b) => b.count - a.count),
    };
  },
};

const openAnswerRule: ResponseRule = {
  check: (_activity, input) => textOf(input, maxOpenAnswerLength),
  results: (_activity, responses, withHidden) => {
    const answers = textsOf(responses);
    return {
      kind: 'texts',
      total: answers.length,
      answers: answers.filter((a) => withHidden || !a.hidden),
    };
  },
};

const isPoint = (value: number) =>
  Number.isInteger(value) && value >= 0 && value <= drawingBoardSize;

const drawingRule: ResponseRule = {
  check: (_activity, { strokes }) => {
    if (strokes === undefined || strokes.length === 0) return invalid('strokes', 'required');
    if (strokes.length > maxDrawingStrokes) return invalid('strokes', 'too_long');
    const wellFormed = strokes.every(
      (stroke) => stroke.length >= 2 && stroke.length % 2 === 0 && stroke.every(isPoint),
    );
    if (!wellFormed) return invalid('strokes', 'invalid_format');
    const points = strokes.reduce((sum, stroke) => sum + stroke.length / 2, 0);
    if (points > maxDrawingPoints) return invalid('strokes', 'too_long');
    return ok({ kind: 'drawing', strokes });
  },
  results: (_activity, responses, withHidden) => {
    const drawings = responses.flatMap((r) =>
      r.answer.kind === 'drawing'
        ? [{ participantId: r.participantId, strokes: r.answer.strokes, hidden: r.hidden }]
        : [],
    );
    return {
      kind: 'drawings',
      total: drawings.length,
      drawings: drawings.filter((d) => withHidden || !d.hidden),
    };
  },
};

const selfCheckRule: ResponseRule = {
  check: (_activity, { rating }) =>
    rating !== undefined && (selfCheckRatings as readonly number[]).includes(rating)
      ? ok({ kind: 'rating', rating })
      : invalid('rating', 'out_of_range'),
  results: (_activity, responses) => {
    const counts = selfCheckRatings.map(() => 0);
    let total = 0;
    for (const { answer } of responses) {
      if (answer.kind !== 'rating') continue;
      const index = answer.rating - 1;
      counts[index] = (counts[index] ?? 0) + 1;
      total += 1;
    }
    return { kind: 'ratings', total, counts };
  },
};

/** How each activity is answered and summed up. A new activity kind is a new entry. */
const rules: Readonly<Record<ActivityKind, ResponseRule>> = {
  poll: choiceRule,
  quick_check: choiceRule,
  word_cloud: wordCloudRule,
  open_answer: openAnswerRule,
  draw: drawingRule,
  self_check: selfCheckRule,
};

/** A student's answer to an activity, checked. */
export const checkAnswer = (activity: SlideActivity, input: LessonAnswerInput): Checked =>
  rules[activity.kind].check(activity, input);

/**
 * One slide's results. Hidden open answers and drawings are left out unless asked for (the
 * teacher's own page); hidden words never count in the cloud.
 */
export const slideResults = (
  activity: SlideActivity,
  responses: readonly LessonResponse[],
  options: { readonly withHidden?: boolean } = {},
): SlideResults => rules[activity.kind].results(activity, responses, options.withHidden ?? false);
