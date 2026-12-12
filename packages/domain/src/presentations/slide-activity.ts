import { ok, type Result } from '../shared/result.ts';
import { invalid, requiredText, type ValidationError } from '../shared/validation.ts';
import type { Slide } from './presentation.ts';

/**
 * What students do on an activity slide when the teacher presents it live. Each kind is defined
 * once below; a new kind is a new entry, and nothing else changes.
 */
export const activityKinds = [
  'poll',
  'word_cloud',
  'open_answer',
  'draw',
  'quick_check',
  'self_check',
] as const;
export type ActivityKind = (typeof activityKinds)[number];

export const maxActivityPromptLength = 300;
export const minActivityOptions = 2;
export const maxActivityOptions = 6;
export const maxActivityOptionLength = 120;

/** A question students answer in their own words, a drawing or a rating. */
export interface OpenActivity {
  readonly kind: 'word_cloud' | 'open_answer' | 'draw' | 'self_check';
  readonly prompt: string;
}

/** A question with choices; no choice is right or wrong. */
export interface PollActivity {
  readonly kind: 'poll';
  readonly prompt: string;
  readonly options: readonly string[];
}

/** A question with one right choice, for checking understanding (practice, never a grade). */
export interface QuickCheckActivity {
  readonly kind: 'quick_check';
  readonly prompt: string;
  readonly options: readonly string[];
  /** The right choice's position in options. */
  readonly answer: number;
}

export type SlideActivity = OpenActivity | PollActivity | QuickCheckActivity;

export interface ActivityInput {
  readonly kind: string;
  readonly prompt?: string | null;
  readonly options?: readonly string[];
  readonly answer?: number | null;
}

type Checked<T> = Result<T, ValidationError>;

interface ActivityDefinition {
  /** The activity from what a teacher (or the AI) wrote, or what is wrong with it. */
  readonly check: (field: string, input: ActivityInput, prompt: string) => Checked<SlideActivity>;
}

function options(field: string, values: readonly string[] | undefined): Checked<string[]> {
  const kept = (values ?? []).map((value) => value.trim()).filter((value) => value !== '');
  if (kept.length < minActivityOptions || kept.length > maxActivityOptions)
    return invalid(`${field}.options`, 'out_of_range');
  if (kept.some((value) => value.length > maxActivityOptionLength))
    return invalid(`${field}.options`, 'too_long');
  return ok(kept);
}

/**
 * Where the chosen choice ends up once blank choices are dropped; null when it is missing or
 * points at a blank one.
 */
function keptPosition(raw: readonly string[], chosen: number | null | undefined): number | null {
  if (chosen === undefined || chosen === null || !Number.isInteger(chosen)) return null;
  if (raw[chosen]?.trim() === '' || raw[chosen] === undefined) return null;
  return raw.slice(0, chosen).filter((value) => value.trim() !== '').length;
}

const openActivity = (kind: OpenActivity['kind']): ActivityDefinition => ({
  check: (_field, _input, prompt) => ok({ kind, prompt }),
});

const definitions: Readonly<Record<ActivityKind, ActivityDefinition>> = {
  poll: {
    check: (field, input, prompt) => {
      const choices = options(field, input.options);
      return choices.ok ? ok({ kind: 'poll', prompt, options: choices.value }) : choices;
    },
  },
  quick_check: {
    check: (field, input, prompt) => {
      const choices = options(field, input.options);
      if (!choices.ok) return choices;
      const answer = keptPosition(input.options ?? [], input.answer);
      if (answer === null) return invalid(`${field}.answer`, 'out_of_range');
      return ok({ kind: 'quick_check', prompt, options: choices.value, answer });
    },
  },
  word_cloud: openActivity('word_cloud'),
  open_answer: openActivity('open_answer'),
  draw: openActivity('draw'),
  self_check: openActivity('self_check'),
};

const isKind = (value: string): value is ActivityKind =>
  (activityKinds as readonly string[]).includes(value);

/** A slide's activity, checked. */
export function checkActivity(field: string, input: ActivityInput): Checked<SlideActivity> {
  if (!isKind(input.kind)) return invalid(`${field}.kind`, 'not_allowed');
  const prompt = requiredText(`${field}.prompt`, input.prompt ?? '', maxActivityPromptLength);
  if (!prompt.ok) return prompt;
  return definitions[input.kind].check(field, input, prompt.value);
}

/**
 * The editor's activity after the teacher picks a kind ('none' for a plain slide): the question
 * and choices already written are kept.
 */
export function startActivity(
  kind: ActivityKind | 'none',
  previous: SlideActivity | null,
): SlideActivity | null {
  if (kind === 'none') return null;
  const prompt = previous?.prompt ?? '';
  const choices = previous !== null && 'options' in previous ? previous.options : ['', ''];
  if (kind === 'poll') return { kind, prompt, options: choices };
  if (kind === 'quick_check') return { kind, prompt, options: choices, answer: 0 };
  return { kind, prompt };
}

const letter = (index: number) => String.fromCharCode(65 + index);

/** The choices as a slide shows them on paper: "A. …", "B. …". */
export const lettered = (choices: readonly string[]): string[] =>
  choices.map((choice, index) => `${letter(index)}. ${choice}`);

/**
 * A slide as plain text for exports (Google Slides, PowerPoint, Canva) and for showing it when it
 * is not live: the question after the slide's own text, the choices as points. Never the answer.
 */
export function withActivityText(slide: Slide): Slide {
  const activity = slide.activity;
  if (activity === null) return slide;
  const choices = 'options' in activity ? lettered(activity.options) : [];
  return {
    ...slide,
    content: slide.content === null ? activity.prompt : `${slide.content}\n${activity.prompt}`,
    bullets: [...slide.bullets, ...choices],
    activity: null,
  };
}

/** How many of the slides students answer on when the presentation is shown live. */
export const activitySlideCount = (slides: readonly Slide[]): number =>
  slides.filter((slide) => slide.activity !== null).length;
