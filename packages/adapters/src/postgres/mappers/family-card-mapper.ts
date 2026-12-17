import {
  languages,
  type ClassId,
  type FamilyCard,
  type FamilyCardId,
  type FamilyCardText,
  type FamilyCardTranslation,
  type FamilyCardTranslations,
  type SchoolId,
} from '@thp/domain';
import type { FamilyCardsTable } from '../schema.ts';
import { oneOf, readJson, toJson, type RowMapper } from './columns.ts';

const fail = (column: string): Error => new Error(`Unexpected value in ${column}`);

const strings = (value: unknown, column: string): string[] => {
  if (!Array.isArray(value) || !value.every((item) => typeof item === 'string')) throw fail(column);
  return value;
};

const record = (value: unknown, column: string): Record<string, unknown> => {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) throw fail(column);
  return value as Record<string, unknown>;
};

const text = (value: unknown, column: string): string => {
  if (typeof value !== 'string') throw fail(column);
  return value;
};

function cardText(value: unknown, column: string): FamilyCardText {
  const row = record(value, column);
  return {
    title: text(row.title, column),
    meaning: text(row.meaning, column),
    steps: strings(row.steps, column),
  };
}

function translationsOf(value: unknown): FamilyCardTranslations {
  const column = 'family_cards.translations';
  const row = record(readJson(value), column);
  const items: unknown = row.items;
  if (!Array.isArray(items)) throw fail(column);
  return {
    status: oneOf(['running', 'ready', 'failed'] as const, row.status, column),
    languages: strings(row.languages, column).map((l) => oneOf(languages, l, column)),
    source: cardText(row.source, column),
    items: items.map((item): FamilyCardTranslation => ({
      language: oneOf(languages, record(item, column).language, column),
      ...cardText(item, column),
    })),
  };
}

export const familyCardMapper: RowMapper<FamilyCard, FamilyCardsTable> = {
  toRow: (card) => ({
    id: card.id,
    school_id: card.schoolId,
    class_id: card.classId,
    standard: card.standard,
    language: card.language,
    title: card.title,
    meaning: card.meaning,
    steps: toJson(card.steps),
    minutes: card.minutes,
    translations: card.translations === null ? null : toJson(card.translations),
    shared_at: card.sharedAt,
    updated_at: card.updatedAt,
  }),
  fromRow: (row) => ({
    id: row.id as FamilyCardId,
    schoolId: row.school_id as SchoolId,
    classId: row.class_id as ClassId,
    standard: row.standard,
    language: oneOf(languages, row.language, 'family_cards.language'),
    title: row.title,
    meaning: row.meaning,
    steps: strings(readJson(row.steps), 'family_cards.steps'),
    minutes: row.minutes,
    translations: row.translations === null ? null : translationsOf(row.translations),
    sharedAt: row.shared_at,
    updatedAt: row.updated_at,
  }),
};
