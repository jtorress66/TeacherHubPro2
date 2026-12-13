import type { Slide } from '../presentations/presentation.ts';
import { lettered, type ActivityKind } from '../presentations/slide-activity.ts';
import type { LessonParticipantId } from '../shared/ids.ts';
import type { LessonParticipant, LessonResponse, ResponseAnswer } from './lesson-response.ts';

/** One answer as the AI sees it: a student number, never a name. A rating is its number, 1 to 4. */
export interface AnonymousAnswer {
  readonly student: number;
  readonly answer: string | number;
}

/** An activity slide with its anonymous answers. */
export interface AnonymousSlide {
  /** Counted from 1, as the teacher sees it. */
  readonly slide: number;
  readonly title: string;
  readonly kind: ActivityKind;
  readonly prompt: string;
  readonly options?: readonly string[];
  /** A quick check's right answer. */
  readonly rightAnswer?: string;
  readonly answers: readonly AnonymousAnswer[];
  /** How many drawings came in: the pictures themselves are never sent. */
  readonly drawings?: number;
}

/** A lesson's answers for the AI, and who each number is (which stays in the app). */
export interface AnonymousLesson {
  readonly slides: readonly AnonymousSlide[];
  readonly studentCount: number;
  readonly students: readonly {
    readonly number: number;
    readonly participantId: LessonParticipantId;
  }[];
}

/** What the class seems to have misunderstood on one slide, as an AI draft for the teacher. */
export interface Misunderstanding {
  readonly slide: number;
  readonly idea: string;
  readonly evidence: string;
  readonly reteach: string;
  /** Student numbers; the teacher's page shows their first names. */
  readonly students: readonly number[];
}

/** The AI's draft of what a class misunderstood and understood in a lesson: never a grade. */
export interface MisconceptionSummary {
  readonly misunderstandings: readonly Misunderstanding[];
  readonly strengths: readonly string[];
}

export const maxMisunderstandings = 5;
export const maxStrengths = 3;
export const maxSummaryTextLength = 400;

const escapePattern = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&');

/** Replaces each whole first name in the text with its student number ("Student 3"). */
export function scrubNames(
  text: string,
  people: readonly { readonly name: string; readonly number: number }[],
): string {
  return people.reduce((scrubbed, { name, number }) => {
    const trimmed = name.trim();
    // One letter would match ordinary words ("a", "y"); `u` counts letters, not code units.
    if (!/^[\s\S]{2,}$/u.test(trimmed)) return scrubbed;
    const whole = new RegExp(
      `(?<![\\p{L}\\p{N}])${escapePattern(trimmed)}(?![\\p{L}\\p{N}])`,
      'giu',
    );
    return scrubbed.replace(whole, `Student ${String(number)}`);
  }, text);
}

function asSent(
  answer: ResponseAnswer,
  options: readonly string[],
  scrub: (text: string) => string,
): string | number | null {
  switch (answer.kind) {
    case 'choice':
      return options[answer.choice] ?? null;
    case 'rating':
      return answer.rating;
    case 'text':
      return scrub(answer.text);
    case 'drawing':
      return null;
  }
}

/**
 * Turns a lesson's answers into what the AI may read: students numbered by when they joined,
 * answers the teacher hid left out, typed names swapped for numbers, drawings only counted.
 */
export function anonymousLesson(
  slides: readonly Slide[],
  participants: readonly LessonParticipant[],
  responses: readonly LessonResponse[],
): AnonymousLesson {
  const ordered = [...participants].sort((a, b) => a.joinedAt.getTime() - b.joinedAt.getTime());
  const numbers = new Map(ordered.map((p, index) => [p.id, index + 1]));
  const people = ordered.map((p, index) => ({ name: p.firstName, number: index + 1 }));
  const scrub = (text: string) => scrubNames(text, people);
  const visible = responses.filter((r) => !r.hidden);

  const anonymous = slides.flatMap((slide, index): AnonymousSlide[] => {
    const activity = slide.activity;
    if (activity === null) return [];
    const mine = visible.filter((r) => r.slide === index);
    if (mine.length === 0) return [];
    const options = 'options' in activity ? lettered(activity.options) : [];
    const answers = mine.flatMap((r): AnonymousAnswer[] => {
      const student = numbers.get(r.participantId);
      const sent = asSent(r.answer, options, scrub);
      return student === undefined || sent === null ? [] : [{ student, answer: sent }];
    });
    const drawings = mine.filter((r) => r.answer.kind === 'drawing').length;
    const right = activity.kind === 'quick_check' ? options[activity.answer] : undefined;
    return [
      {
        slide: index + 1,
        title: slide.title,
        kind: activity.kind,
        prompt: activity.prompt,
        ...(options.length > 0 ? { options } : {}),
        ...(right === undefined ? {} : { rightAnswer: right }),
        answers,
        ...(drawings > 0 ? { drawings } : {}),
      },
    ];
  });

  return {
    slides: anonymous,
    studentCount: ordered.length,
    students: ordered.map((p, index) => ({ number: index + 1, participantId: p.id })),
  };
}
