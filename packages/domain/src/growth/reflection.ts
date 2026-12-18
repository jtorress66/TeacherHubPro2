import type { GrowthGoalId, LessonPlanId, ReflectionId, SchoolId, UserId } from '../shared/ids.ts';
import type { Language } from '../shared/language.ts';
import { ok, type Result } from '../shared/result.ts';
import { invalid, outOfRange, type ValidationError } from '../shared/validation.ts';

export const reflectionLimits = {
  answer: 1500,
  strengths: { min: 1, max: 3 },
  strength: 300,
  strategies: { min: 2, max: 3 },
  strategyName: 100,
  strategyHow: 400,
  nextStep: 300,
} as const;

/** The teacher's three answers about one lesson; any may be blank, not all. */
export interface ReflectionAnswers {
  readonly wentWell: string;
  readonly didnt: string;
  readonly tryNext: string;
}

export interface CoachStrategy {
  readonly name: string;
  readonly how: string;
}

/** The AI coach's reply: strengths it noticed, strategies to try and one small next step. */
export interface Coaching {
  readonly strengths: readonly string[];
  readonly strategies: readonly CoachStrategy[];
  readonly nextStep: string;
}

export const coachingStatuses = ['waiting', 'ready', 'failed'] as const;
export type CoachingStatus = (typeof coachingStatuses)[number];

/** Whether the teacher kept a strategy on their "Try next" list, and tried it. */
export const ideaStates = ['none', 'saved', 'done'] as const;
export type IdeaState = (typeof ideaStates)[number];

export const isIdeaState = (value: unknown): value is IdeaState =>
  typeof value === 'string' && (ideaStates as readonly string[]).includes(value);

/**
 * A teacher's reflection on a lesson, with the AI coach's reply. Private to the teacher who
 * wrote it.
 */
export interface Reflection {
  readonly id: ReflectionId;
  readonly schoolId: SchoolId;
  readonly ownerId: UserId;
  readonly lessonPlanId: LessonPlanId | null;
  readonly goalId: GrowthGoalId | null;
  readonly answers: ReflectionAnswers;
  readonly language: Language;
  readonly coachingStatus: CoachingStatus;
  readonly coaching: Coaching | null;
  /** One per strategy of the coaching, in its order. */
  readonly ideas: readonly IdeaState[];
  readonly createdAt: Date;
  readonly updatedAt: Date;
}

/** Trims the answers; each has a length limit and at least one must be filled in. */
export function checkAnswers(input: ReflectionAnswers): Result<ReflectionAnswers, ValidationError> {
  const answers = {
    wentWell: input.wentWell.trim(),
    didnt: input.didnt.trim(),
    tryNext: input.tryNext.trim(),
  };
  for (const [field, text] of Object.entries(answers)) {
    if (text.length > reflectionLimits.answer) return invalid(field, 'too_long');
  }
  if (Object.values(answers).every((text) => text === '')) return invalid('wentWell', 'required');
  return ok(answers);
}

export function newReflection(
  facts: Pick<Reflection, 'id' | 'schoolId' | 'ownerId' | 'lessonPlanId' | 'goalId' | 'language'>,
  answers: ReflectionAnswers,
  now: Date,
): Result<Reflection, ValidationError> {
  const checked = checkAnswers(answers);
  if (!checked.ok) return checked;
  return ok({
    ...facts,
    answers: checked.value,
    coachingStatus: 'waiting',
    coaching: null,
    ideas: [],
    createdAt: now,
    updatedAt: now,
  });
}

function filled(
  field: string,
  values: readonly unknown[],
  maxLength: number,
): Result<string[], ValidationError> {
  const texts: string[] = [];
  for (const value of values) {
    const text = typeof value === 'string' ? value.trim() : '';
    if (text === '') return invalid(field, 'required');
    if (text.length > maxLength) return invalid(field, 'too_long');
    texts.push(text);
  }
  return ok(texts);
}

/** Checks the AI coach's reply: its counts and lengths. */
export function checkCoaching(coaching: Coaching): Result<Coaching, ValidationError> {
  const { strengths: s, strategies: g } = reflectionLimits;
  if (coaching.strengths.length < s.min || coaching.strengths.length > s.max) {
    return outOfRange('strengths', s);
  }
  const strengths = filled('strengths', coaching.strengths, reflectionLimits.strength);
  if (!strengths.ok) return strengths;
  if (coaching.strategies.length < g.min || coaching.strategies.length > g.max) {
    return outOfRange('strategies', g);
  }
  const names = filled(
    'strategies',
    coaching.strategies.map((x) => x.name),
    reflectionLimits.strategyName,
  );
  if (!names.ok) return names;
  const hows = filled(
    'strategies',
    coaching.strategies.map((x) => x.how),
    reflectionLimits.strategyHow,
  );
  if (!hows.ok) return hows;
  const nextStep = filled('nextStep', [coaching.nextStep], reflectionLimits.nextStep);
  if (!nextStep.ok) return nextStep;
  return ok({
    strengths: strengths.value,
    strategies: names.value.map((name, i) => ({ name, how: hows.value[i] ?? '' })),
    nextStep: nextStep.value[0] ?? '',
  });
}

export function withCoaching(
  reflection: Reflection,
  coaching: Coaching,
  now: Date,
): Result<Reflection, ValidationError> {
  const checked = checkCoaching(coaching);
  if (!checked.ok) return checked;
  return ok({
    ...reflection,
    coachingStatus: 'ready',
    coaching: checked.value,
    ideas: checked.value.strategies.map(() => 'none'),
    updatedAt: now,
  });
}

export const coachingFailed = (reflection: Reflection, now: Date): Reflection => ({
  ...reflection,
  coachingStatus: 'failed',
  updatedAt: now,
});

/** Asks for coaching again after it failed; a reflection with coaching keeps it. */
export function retryCoaching(
  reflection: Reflection,
  now: Date,
): Result<Reflection, ValidationError> {
  if (reflection.coachingStatus !== 'failed') return invalid('coaching', 'not_allowed');
  return ok({ ...reflection, coachingStatus: 'waiting', updatedAt: now });
}

/** Keeps a strategy on the "Try next" list, marks it tried, or takes it off. */
export function setIdea(
  reflection: Reflection,
  index: number,
  state: IdeaState,
  now: Date,
): Result<Reflection, ValidationError> {
  if (reflection.coaching === null || !Number.isInteger(index)) {
    return invalid('idea', 'not_allowed');
  }
  if (index < 0 || index >= reflection.ideas.length) return invalid('idea', 'out_of_range');
  return ok({
    ...reflection,
    ideas: reflection.ideas.map((current, i) => (i === index ? state : current)),
    updatedAt: now,
  });
}

/** One strategy on the teacher's "Try next" list. */
export interface TryNextIdea {
  readonly reflectionId: ReflectionId;
  readonly index: number;
  readonly strategy: CoachStrategy;
  readonly state: Exclude<IdeaState, 'none'>;
  readonly savedFrom: Date;
}

/** Saved strategies first, then those tried; newest reflection first within each. */
export function tryNextList(reflections: readonly Reflection[]): TryNextIdea[] {
  const ideas = reflections.flatMap((r) =>
    r.ideas.flatMap((state, index): TryNextIdea[] => {
      const strategy = r.coaching?.strategies[index];
      return state === 'none' || strategy === undefined
        ? []
        : [{ reflectionId: r.id, index, strategy, state, savedFrom: r.createdAt }];
    }),
  );
  return ideas.sort(
    (a, b) =>
      (a.state === 'saved' ? 0 : 1) - (b.state === 'saved' ? 0 : 1) ||
      b.savedFrom.getTime() - a.savedFrom.getTime() ||
      a.index - b.index,
  );
}
