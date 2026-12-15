import type { ValidationError } from '../shared/validation.ts';
import type { ContentKind, ContentOf, GameContent } from './content.ts';
import { convertContent, converts } from './conversions.ts';
import { practisedItems } from './game-practice.ts';
import { seededRandom, type Random } from './random.ts';

/** How a finished round went: one result per scorable item. */
export interface RoundScore {
  readonly score: number;
  readonly total: number;
  readonly results: readonly boolean[];
}

/** An answer as the review shows it: a word or option, or true / false (translated on screen). */
export type ReviewAnswer = { readonly text: string } | { readonly truth: boolean };

/** One missed item after a round: what was asked, what was given, the right answer and why. */
export interface ReviewItem {
  readonly prompt: string;
  /** Null when the item was left unanswered. */
  readonly given: ReviewAnswer | null;
  readonly right: ReviewAnswer;
  /** The teacher's explanation, if the item has one. */
  readonly explanation: string | null;
}

export interface ModeView {
  readonly mode: string;
}

/**
 * A way to play a game. A mode only prepares rounds and scores them; the seed rebuilds the
 * same round, so the answer key never leaves the server and play-again is a new seed.
 */
export interface GameMode<V extends ModeView = ModeView> {
  readonly id: V['mode'];
  /** The kind of content the mode plays (other kinds may convert to it). */
  readonly kind: ContentKind;
  plays(kind: ContentKind): boolean;
  /** Rules beyond the content's own (e.g. word search letters); null when it suits. */
  unsuitable(content: GameContent): ValidationError | null;
  /** What the player sees: never the answers. */
  prepare(content: GameContent, seed: number): V;
  /** Perfect answers for the round. */
  solve(content: GameContent, seed: number): unknown;
  /** Scores the player's answers; malformed answers score as wrong and never throw. */
  score(content: GameContent, seed: number, answers: unknown): RoundScore;
  /** The missed items with their right answers; empty for modes without a review. */
  review(content: GameContent, seed: number, answers: unknown): readonly ReviewItem[];
  /** Every item of the round as the review shows it, in round order (missed or not). */
  reviewAll(content: GameContent, seed: number, answers: unknown): readonly ReviewItem[];
  /** How much of each item's points the answers earn, from 0 to 1 (close slider answers earn part). */
  credit(content: GameContent, seed: number, answers: unknown): readonly number[];
  /** Whether each item counts toward the score (a poll does not). */
  counts(content: GameContent, seed: number): readonly boolean[];
  /**
   * Which game item each place of the round shows, for modes whose mistakes can be practised one
   * by one; null for the others (a word search or memory has no single item to replay).
   */
  order(content: GameContent, seed: number): readonly number[] | null;
  /**
   * The content of only these game items (in the mode's own kind, in the game's order), to
   * practise them; null when the mode has no practice or the item numbers are not the game's.
   */
  focus(content: GameContent, items: readonly number[]): GameContent | null;
  /** Whether students can practise what they missed in this mode. */
  readonly practises: boolean;
  /** A practice round's misses (`missed`, as the practice content numbers them) as game items. */
  practised(focus: readonly number[], missed: readonly number[]): number[];
}

export interface PreparedRound<V, Key> {
  readonly view: V;
  readonly key: Key;
  /** Each item's explanation in round order; never sent to the player before the review. */
  readonly explanations?: readonly (string | null)[];
  /** Which content item each place shows (needed by modes that practise mistakes). */
  readonly order?: readonly number[];
}

export interface ModeDefinition<K extends ContentKind, V extends ModeView, Key> {
  readonly id: V['mode'];
  readonly kind: K;
  readonly unsuitable?: (content: ContentOf<K>) => ValidationError | null;
  prepare(content: ContentOf<K>, random: Random): PreparedRound<V, Key>;
  solve(key: Key): unknown;
  score(key: Key, answers: unknown): RoundScore;
  /** Every item of the round as the review shows it, in round order (missed ones are kept). */
  readonly review?: (round: PreparedRound<V, Key>, answers: unknown) => readonly ReviewItem[];
  /** Each item's credit from 0 to 1; by default 1 for a right answer and 0 otherwise. */
  readonly credit?: (key: Key, answers: unknown) => readonly number[];
  /** Whether each item counts; by default every item does. */
  readonly counts?: (key: Key) => readonly boolean[];
  /** True when one mistake is one item, so missed items can be replayed (prepare gives `order`). */
  readonly practises?: boolean;
  /**
   * The practice content for the chosen game items, when it is not simply those items: it must
   * keep every item in its place, so a practice round's misses keep the game's numbers.
   */
  readonly practiceContent?: (content: ContentOf<K>, chosen: readonly number[]) => ContentOf<K>;
}

/** Builds a mode from its typed parts: seeding and content conversion live here once. */
export function defineMode<K extends ContentKind, V extends ModeView, Key>(
  definition: ModeDefinition<K, V, Key>,
): GameMode<V> {
  const contentFor = (content: GameContent, random: Random): ContentOf<K> => {
    if (content.kind === definition.kind) return content as ContentOf<K>;
    const converted = convertContent(content, definition.kind, random);
    if (converted === null) {
      throw new Error(`${definition.id} cannot play ${content.kind} content`);
    }
    return converted as ContentOf<K>;
  };
  const round = (content: GameContent, seed: number): PreparedRound<V, Key> => {
    const random = seededRandom(seed);
    return definition.prepare(contentFor(content, random), random);
  };

  return {
    id: definition.id,
    kind: definition.kind,
    plays: (kind) => kind === definition.kind || converts(kind, definition.kind),
    unsuitable: (content) => definition.unsuitable?.(contentFor(content, seededRandom(0))) ?? null,
    prepare: (content, seed) => round(content, seed).view,
    solve: (content, seed) => definition.solve(round(content, seed).key),
    score: (content, seed, answers) => definition.score(round(content, seed).key, answers),
    review(content, seed, answers) {
      if (definition.review === undefined) return [];
      const prepared = round(content, seed);
      const { results } = definition.score(prepared.key, answers);
      return definition.review(prepared, answers).filter((_, index) => results[index] === false);
    },
    reviewAll: (content, seed, answers) => definition.review?.(round(content, seed), answers) ?? [],
    credit(content, seed, answers) {
      const { key } = round(content, seed);
      if (definition.credit !== undefined) return definition.credit(key, answers);
      return definition.score(key, answers).results.map((right) => (right ? 1 : 0));
    },
    counts(content, seed) {
      const { key } = round(content, seed);
      if (definition.counts !== undefined) return definition.counts(key);
      return definition.score(key, []).results.map(() => true);
    },
    order: (content, seed) =>
      definition.practises === true ? (round(content, seed).order ?? null) : null,
    focus(content, items) {
      if (definition.practises !== true) return null;
      // Converted once, the same way every time, so a practice round is the same set of items.
      const own = contentFor(content, seededRandom(0));
      const chosen = [...items].sort((a, b) => a - b);
      const valid =
        chosen.length > 0 &&
        chosen.every(
          (item, place) =>
            Number.isInteger(item) &&
            item >= 0 &&
            item < own.items.length &&
            item !== chosen[place - 1],
        );
      if (!valid) return null;
      if (definition.practiceContent !== undefined) return definition.practiceContent(own, chosen);
      return { ...own, items: chosen.map((item) => own.items[item]) };
    },
    practises: definition.practises === true,
    practised: (focus, missed) =>
      definition.practiceContent === undefined ? practisedItems(focus, missed) : [...missed],
  };
}

/** The answers as a list; anything else is no answers. */
export const listOf = (answers: unknown): readonly unknown[] =>
  Array.isArray(answers) ? (answers as unknown[]) : [];

const normalised = (text: string): string =>
  text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLocaleLowerCase()
    .replace(/\s+/gu, ' ')
    .trim()
    .replace(/[.!?,;:]+$/u, '');

/** A typed answer matches regardless of case, accents, spacing or end punctuation. */
export const sameAnswer = (typed: unknown, expected: string): boolean =>
  typeof typed === 'string' && normalised(typed) === normalised(expected);

/** A term as the upper-case letters (or characters) a grid holds. */
export const gridLetters = (term: string): string[] =>
  Array.from(term.toLocaleUpperCase()).filter((char) => /[\p{L}\p{N}]/u.test(char));

/** Each item's explanation, or null. */
export const explanationsOf = (
  items: readonly { readonly explanation?: string }[],
): (string | null)[] => items.map((item) => item.explanation ?? null);

/** The given answer at a place, if it is a string with something in it. */
export const typedAt = (answers: unknown, index: number): ReviewAnswer | null => {
  const typed = listOf(answers)[index];
  return typeof typed === 'string' && typed.trim() !== '' ? { text: typed.trim() } : null;
};

/** Scores per-item results. */
export const scored = (results: readonly boolean[]): RoundScore => ({
  score: results.filter(Boolean).length,
  total: results.length,
  results,
});
