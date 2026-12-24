import { assistantSubjects, type AssistantSubject } from '../assistant/content-request.ts';
import { isLanguage, type Language } from '../shared/language.ts';
import { ok, type Result } from '../shared/result.ts';
import {
  invalid,
  isWholeNumberIn,
  outOfRange,
  requiredText,
  type ValidationError,
} from '../shared/validation.ts';
import { draftDifficulties, type DraftDifficulty } from '../lesson-plans/draft-options.ts';
import { isGradeLevel, type GradeLevel } from '../standards/common-core.ts';
import { chosenCourse } from '../standards/chosen-course.ts';
import { officialStandards, type StandardsBook } from '../standards/standards-list.ts';
import {
  defaultStandardsList,
  isStandardsListId,
  type StandardsListId,
} from '../standards/standards-list-ids.ts';
import { parseMaterialSupports, type MaterialSupportArea } from '../students/material-supports.ts';
import { isContentKind, maxItemTextLength, minItemsFor, type ContentKind } from './content.ts';
import { wordSearchLimits } from './modes/word-search.ts';

/** What a teacher asks the game writer for. It holds no class or student data. */
export interface GameRequest {
  readonly kind: ContentKind;
  readonly subject: AssistantSubject;
  readonly grade: GradeLevel;
  readonly topic: string;
  /** Items to write (groups: how many groups). */
  readonly count: number;
  readonly language: Language;
  /** Items already in the game, so asking again writes fresh ones. */
  readonly avoid: readonly string[];
  /** An official code to aim at, or none. */
  readonly standard: string | null;
  readonly difficulty: DraftDifficulty;
  /** Learning-support areas built into the game for everyone (needs, never conditions). */
  readonly supports: readonly MaterialSupportArea[];
  /** The official list the AI may tag the items from. */
  readonly standardsList: StandardsListId;
  /** The high school course, where the list goes by course. */
  readonly standardsCourse?: string;
}

export interface GameRequestInput {
  readonly kind: string;
  readonly subject: string;
  readonly grade: string;
  readonly topic: string;
  readonly language: string;
  readonly count?: number;
  readonly avoid?: readonly string[];
  readonly standard?: string | null;
  readonly difficulty?: string;
  readonly supports?: readonly string[];
  readonly standardsList?: string;
  readonly standardsCourse?: string;
}

export interface CountRange {
  readonly min: number;
  readonly max: number;
  readonly default: number;
}

const defaultItems = 8;
const maxAvoid = 30;

/** Pairs stop at what a word search holds, so every pairs mode can play what is written. */
const maxItems: Readonly<Record<Exclude<ContentKind, 'groups'>, number>> = {
  questions: 20,
  statements: 20,
  sentences: 20,
  pairs: wordSearchLimits.maxWords,
  steps: 12,
};

export const gameCountRange = (kind: ContentKind): CountRange =>
  kind === 'groups'
    ? { min: 2, max: 4, default: 3 }
    : { min: minItemsFor(kind), max: maxItems[kind], default: defaultItems };

const isDifficulty = (value: string): value is DraftDifficulty =>
  (draftDifficulties as readonly string[]).includes(value);

const isSubject = (value: string): value is AssistantSubject =>
  (assistantSubjects as readonly string[]).includes(value);

/** `book` holds the standards the school works with; `standard` must be one of them. */
export function createGameRequest(
  input: GameRequestInput,
  book: StandardsBook = officialStandards,
): Result<GameRequest, ValidationError> {
  if (!isContentKind(input.kind)) return invalid('kind', 'invalid_format');
  if (!isSubject(input.subject)) return invalid('subject', 'invalid_format');
  if (!isGradeLevel(input.grade)) return invalid('grade', 'invalid_format');
  if (!isLanguage(input.language)) return invalid('language', 'invalid_format');
  const topic = requiredText('topic', input.topic);
  if (!topic.ok) return topic;
  const range = gameCountRange(input.kind);
  const count = input.count ?? range.default;
  if (!isWholeNumberIn(count, range)) return outOfRange('count', range);
  const standard = input.standard?.trim() ?? '';
  if (standard !== '' && book.find(standard) === null) {
    return invalid('standard', 'invalid_format');
  }
  const difficulty = input.difficulty ?? 'medium';
  if (!isDifficulty(difficulty)) return invalid('difficulty', 'invalid_format');
  const avoid = (input.avoid ?? [])
    .map((item) => item.trim().slice(0, maxItemTextLength))
    .filter((item) => item !== '')
    .slice(0, maxAvoid);
  const supports = parseMaterialSupports('supports', input.supports);
  if (!supports.ok) return supports;
  const standardsList = input.standardsList ?? defaultStandardsList;
  if (!isStandardsListId(standardsList)) return invalid('standardsList', 'not_allowed');
  const course = chosenCourse({
    standardsList,
    subject: input.subject,
    grade: input.grade,
    course: input.standardsCourse,
  });
  if (!course.ok) return course;
  return ok({
    kind: input.kind,
    subject: input.subject,
    grade: input.grade,
    topic: topic.value,
    count,
    language: input.language,
    avoid,
    standard: standard === '' ? null : standard,
    difficulty,
    supports: supports.value,
    standardsList,
    ...(course.value === null ? {} : { standardsCourse: course.value }),
  });
}
