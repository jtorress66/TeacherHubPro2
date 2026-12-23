import {
  allModes,
  defaultGameModes,
  isLanguage,
  type ClassId,
  type ContentKind,
  type GameContent,
  type GameId,
  type GameModeChoice,
  type GradeCategoryId,
  type ValidationError,
} from '@thp/domain';
import type { GameDraftInput, UseCaseError } from '@thp/application';
import { createTranslator, defaultLocale, isLocale, type Locale } from '@thp/i18n';
import { formErrors, messageFor } from './error-messages.ts';
import { parseContentJson } from './game-content-schema.ts';
import { parseContentText } from './game-text.ts';
import { standardsField } from './standards-field.ts';
import { supportsField } from './support-areas.ts';

// Form shapes for games. Only the shape is read here: the domain checks the values.

const field = (data: FormData, name: string): string => {
  const value = data.get(name);
  return typeof value === 'string' ? value.trim() : '';
};

const pageLocale = (data: FormData): Locale => {
  const value = data.get('locale');
  return isLocale(value) ? value : defaultLocale;
};

const languageOf = (data: FormData, locale: Locale): string => {
  const chosen = field(data, 'language');
  return isLanguage(chosen) ? chosen : locale;
};

/** "All modes" first, then every mode. */
export const gameModeChoices: readonly GameModeChoice[] = [
  allModes,
  ...defaultGameModes.all().map((mode) => mode.id),
];

/** The kind of content a mode plays ("all modes" plays pairs). */
export const kindForMode = (mode: string): ContentKind =>
  mode === allModes ? 'pairs' : (defaultGameModes.get(mode)?.kind ?? 'questions');

export interface GameFormInput {
  readonly title: string;
  readonly mode: string;
  readonly content: GameContent;
  readonly classId: ClassId | null;
  readonly language: string;
}

/** The builder's cards when it sent them (as JSON), else the "Edit as text" box. */
function contentOf(data: FormData, kind: ContentKind): GameContent {
  const json = field(data, 'contentJson');
  if (json === '') return parseContentText(kind, field(data, 'content'));
  return parseContentJson(kind, json) ?? { kind, items: [] };
}

export function parseGameForm(data: FormData): { locale: Locale; input: GameFormInput } {
  const locale = pageLocale(data);
  const mode = field(data, 'mode');
  const classId = field(data, 'classId');
  return {
    locale,
    input: {
      title: field(data, 'title'),
      mode,
      content: contentOf(data, kindForMode(mode)),
      classId: classId === '' ? null : (classId as ClassId),
      language: languageOf(data, locale),
    },
  };
}

/** The message for an item's picture or standards problem, said the game builder's way. */
function itemMessage(error: ValidationError, locale: Locale): string | null {
  const t = createTranslator(locale);
  if (error.field.endsWith('.picture.alt') && error.code === 'required') {
    return t('games.pictureAltRequired');
  }
  if (!error.field.endsWith('.standards')) return null;
  if (error.code === 'out_of_range') return t('games.standardsTooMany');
  if (error.code === 'too_long') return t('standards.assignmentTooLong');
  return t('games.standardsSpaces');
}

/** Errors for the game form: an item's problem goes under the content, numbered from 1. */
export function gameFormErrors(error: UseCaseError, locale: Locale): Record<string, string> {
  if (!('field' in error) || !error.field.startsWith('items')) return formErrors(error, locale);
  const t = createTranslator(locale);
  const item = /^items\.(\d+)/u.exec(error.field)?.[1];
  if (item === undefined) {
    return {
      content: error.code === 'too_short' ? t('games.tooFewItems') : t('games.tooManyItems'),
    };
  }
  const message = itemMessage(error, locale) ?? messageFor(error, locale);
  return { content: t('games.itemError', { item: Number(item) + 1, message }) };
}

export function parseGradingForm(data: FormData) {
  const categoryId = field(data, 'categoryId');
  const points = field(data, 'points');
  return {
    countAsGrade: data.get('countAsGrade') === 'on',
    method: field(data, 'method'),
    points: points === '' ? Number.NaN : Number(points),
    categoryId: categoryId === '' ? null : (categoryId as GradeCategoryId),
  };
}

export function parseGameDraftForm(data: FormData): {
  locale: Locale;
  mode: string;
  input: Omit<GameDraftInput, 'actor'>;
} {
  const locale = pageLocale(data);
  const mode = field(data, 'mode');
  const count = field(data, 'count');
  const gameId = field(data, 'gameId');
  return {
    locale,
    mode,
    input: {
      kind: kindForMode(mode),
      subject: field(data, 'subject'),
      grade: field(data, 'grade'),
      topic: field(data, 'topic'),
      ...(count === '' ? {} : { count: Number(count) }),
      language: languageOf(data, locale),
      ...(gameId === '' ? {} : { gameId: gameId as GameId }),
      ...supportsField(data),
      ...standardsField(data),
    },
  };
}

const scorePrefix = 'score:';

/** The scores the teacher changed before confirming; blank ones keep the draft. */
export function parseConfirmScores(data: FormData): Record<string, number> {
  const scores: Record<string, number> = {};
  for (const [key, value] of data.entries()) {
    if (!key.startsWith(scorePrefix) || typeof value !== 'string' || value.trim() === '') continue;
    scores[key.slice(scorePrefix.length)] = Number(value);
  }
  return scores;
}

/** A play's time as m:ss. */
export function formatDuration(ms: number): string {
  const seconds = Math.round(ms / 1000);
  return `${String(Math.floor(seconds / 60))}:${String(seconds % 60).padStart(2, '0')}`;
}
