import { namesACondition } from '../assignments/assignment-version.ts';
import { fingerprint } from '../shared/fingerprint.ts';
import type { GameId, GameVersionId, SchoolId, StudentId, UserId } from '../shared/ids.ts';
import { err, ok, type Result } from '../shared/result.ts';
import type { MaterialSupportArea } from '../students/material-supports.ts';
import { blank, validateContent, type ContentOf, type GameContent } from './content.ts';
import type { Game } from './game.ts';
import { maxItemTextLength, sameText } from './item-text.ts';
import type { QuestionItem } from './question-types.ts';

/**
 * One game item's wording in an adapted version: a question's prompt and its choices, a
 * statement, a sentence (with its one blank) or a step. Answers never change, so they are not here.
 */
export interface AdaptedGameItem {
  /** The item's place in the game, which never changes. */
  readonly index: number;
  readonly text: string;
  /** A choice or poll question's options, in the same order; empty for every other item. */
  readonly options: readonly string[];
}

export interface AdaptedGameText {
  readonly items: readonly AdaptedGameItem[];
}

/** The kinds whose wording may be adapted. Pairs and groups stay as they are (the plan). */
export const adaptableGameKinds = ['questions', 'statements', 'sentences', 'steps'] as const;
export type AdaptableGameKind = (typeof adaptableGameKinds)[number];

/** What the AI is given: the kind and the wording only, never answers, explanations or standards. */
export interface AdaptableGameText extends AdaptedGameText {
  readonly kind: AdaptableGameKind;
}

/**
 * A version of a game the teacher approved for some students, written for areas of need. Same
 * items, answers and answer positions, pictures, explanations and standards: only the wording
 * differs. A student sees it without any label; it stops applying once the original's wording
 * changes.
 */
export interface GameVersion {
  readonly id: GameVersionId;
  readonly schoolId: SchoolId;
  readonly gameId: GameId;
  readonly areas: readonly MaterialSupportArea[];
  readonly text: AdaptedGameText;
  readonly studentIds: readonly StudentId[];
  /** The original's wording when the version was drafted (see gameSourceKeyOf). */
  readonly sourceKey: string;
  readonly approvedBy: UserId;
  readonly approvedAt: Date;
}

export type GameAdaptationProblem =
  | 'items_changed'
  | 'choices_changed'
  | 'blank_text'
  | 'too_long'
  | 'invalid_items'
  | 'names_a_condition';

type AdaptableContent = ContentOf<AdaptableGameKind>;

const isAdaptableContent = (content: GameContent): content is AdaptableContent =>
  (adaptableGameKinds as readonly string[]).includes(content.kind);

export const isAdaptableGame = (game: Game): boolean => isAdaptableContent(game.content);

const questionOptions = (item: QuestionItem): readonly string[] =>
  item.type === undefined || item.type === 'choice' || item.type === 'poll' ? item.options : [];

const wordingOf = (content: AdaptableContent): { text: string; options: readonly string[] }[] => {
  switch (content.kind) {
    case 'questions':
      return content.items.map((item) => ({ text: item.prompt, options: questionOptions(item) }));
    case 'statements':
      return content.items.map((item) => ({ text: item.statement, options: [] }));
    case 'sentences':
      return content.items.map((item) => ({ text: item.text, options: [] }));
    case 'steps':
      return content.items.map((item) => ({ text: item, options: [] }));
  }
};

/** The game's adaptable wording, or null for pairs and groups. */
export function adaptableGameText(game: Game): AdaptableGameText | null {
  const { content } = game;
  if (!isAdaptableContent(content)) return null;
  return {
    kind: content.kind,
    items: wordingOf(content).map((wording, index) => ({ index, ...wording })),
  };
}

const rewordQuestion = (item: QuestionItem, text: AdaptedGameItem): QuestionItem => {
  const worded = { ...item, prompt: text.text };
  return questionOptions(item).length === 0
    ? worded
    : ({ ...worded, options: text.options } as QuestionItem);
};

function rewordedContent(content: GameContent, text: AdaptedGameText): GameContent {
  const at = (index: number) => text.items.find((item) => item.index === index);
  switch (content.kind) {
    case 'questions':
      return {
        kind: 'questions',
        items: content.items.map((item, i) => {
          const adapted = at(i);
          return adapted === undefined ? item : rewordQuestion(item, adapted);
        }),
      };
    case 'statements':
      return {
        kind: 'statements',
        items: content.items.map((item, i) => ({
          ...item,
          statement: at(i)?.text ?? item.statement,
        })),
      };
    case 'sentences':
      return {
        kind: 'sentences',
        items: content.items.map((item, i) => ({ ...item, text: at(i)?.text ?? item.text })),
      };
    case 'steps':
      return { kind: 'steps', items: content.items.map((item, i) => at(i)?.text ?? item) };
    case 'pairs':
    case 'groups':
      return content;
  }
}

/** The game as a student with this version plays it: its wording, the original's answers. */
export const adaptedGame = (game: Game, text: AdaptedGameText): Game => ({
  ...game,
  content: rewordedContent(game.content, text),
});

const allText = (text: AdaptedGameText): string =>
  text.items.flatMap((item) => [item.text, ...item.options]).join('\n');

/**
 * The wording-only check, against the wording the AI was given: the same items in the same order,
 * the same number of choices, no blank or overlong text, one blank in each sentence, distinct
 * choices, and no condition named.
 */
export function checkAdaptedGameText(
  original: AdaptableGameText,
  text: AdaptedGameText,
): Result<AdaptedGameText, GameAdaptationProblem> {
  if (
    text.items.length !== original.items.length ||
    text.items.some((item, i) => item.index !== i)
  ) {
    return err('items_changed');
  }
  if (text.items.some((item, i) => item.options.length !== original.items[i]?.options.length)) {
    return err('choices_changed');
  }
  const texts = text.items.flatMap((item) => [item.text, ...item.options]);
  if (texts.some((value) => value.trim() === '')) return err('blank_text');
  if (texts.some((value) => value.length > maxItemTextLength)) return err('too_long');
  if (namesACondition(allText(text)) && !namesACondition(allText(original))) {
    return err('names_a_condition');
  }
  const oneBlank = (item: AdaptedGameItem) => item.text.split(blank).length === 2;
  const distinct = (item: AdaptedGameItem) =>
    new Set(item.options.map(sameText)).size === item.options.length;
  if (original.kind === 'sentences' && !text.items.every(oneBlank)) return err('invalid_items');
  if (!text.items.every(distinct)) return err('invalid_items');
  return ok(text);
}

/**
 * An adapted version as the app may keep it: the wording check, and a game that still meets every
 * quality rule (a sentence's blank never given away by its own wording, distinct steps).
 */
export function checkGameAdaptation(
  game: Game,
  text: AdaptedGameText,
): Result<AdaptedGameText, GameAdaptationProblem> {
  const original = adaptableGameText(game);
  if (original === null) return err('items_changed');
  const checked = checkAdaptedGameText(original, text);
  if (!checked.ok) return checked;
  if (!validateContent(rewordedContent(game.content, text)).ok) return err('invalid_items');
  return ok(text);
}

/**
 * A short fingerprint of the original's wording (and each sentence's answer, which the wording
 * must not give away): changes when any of it does, not when answers or explanations change.
 */
export function gameSourceKeyOf(game: Game): string {
  const text = adaptableGameText(game);
  const answers =
    game.content.kind === 'sentences' ? game.content.items.map((item) => item.answer) : [];
  return fingerprint(JSON.stringify([game.content.kind, text?.items ?? [], answers]));
}

/** The version a student plays: one that lists them and still matches the original's wording. */
export function gameVersionFor(
  game: Game,
  versions: readonly GameVersion[],
  studentId: StudentId,
): GameVersion | null {
  const key = gameSourceKeyOf(game);
  return versions.find((v) => v.sourceKey === key && v.studentIds.includes(studentId)) ?? null;
}

/** A version without these students (they moved to another version of the game). */
export const withoutGameStudents = (
  version: GameVersion,
  studentIds: readonly string[],
): GameVersion => ({
  ...version,
  studentIds: version.studentIds.filter((id) => !studentIds.includes(id)),
});
