import {
  materialSupportAreas,
  type AdaptedGameItem,
  type AdaptedGameText,
  type GameId,
  type GameVersion,
  type GameVersionId,
  type SchoolId,
  type StudentId,
  type UserId,
} from '@thp/domain';
import type { GameVersionsTable } from '../schema.ts';
import { oneOf, readJson, toJson, type RowMapper } from './columns.ts';

const contentColumn = 'game_versions.content';

const list = (value: unknown, column: string): unknown[] => {
  const parsed = readJson(value);
  if (!Array.isArray(parsed)) throw new Error(`Unexpected value in ${column}`);
  return parsed;
};

const text = (value: unknown): string => {
  if (typeof value !== 'string') throw new Error(`Unexpected value in ${contentColumn}`);
  return value;
};

const item = (value: unknown): AdaptedGameItem => {
  const row = (value ?? {}) as Record<string, unknown>;
  if (typeof row.index !== 'number') throw new Error(`Unexpected value in ${contentColumn}`);
  return {
    index: row.index,
    text: text(row.text),
    options: list(row.options, contentColumn).map(text),
  };
};

function contentOf(value: unknown): AdaptedGameText {
  const parsed = readJson(value);
  if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) {
    throw new Error(`Unexpected value in ${contentColumn}`);
  }
  return { items: list((parsed as Record<string, unknown>).items, contentColumn).map(item) };
}

export const gameVersionMapper: RowMapper<GameVersion, GameVersionsTable> = {
  toRow: (version) => ({
    id: version.id,
    school_id: version.schoolId,
    game_id: version.gameId,
    areas: toJson(version.areas),
    content: toJson(version.text),
    student_ids: toJson(version.studentIds),
    source_key: version.sourceKey,
    approved_by: version.approvedBy,
    approved_at: version.approvedAt,
  }),
  fromRow: (row) => ({
    id: row.id as GameVersionId,
    schoolId: row.school_id as SchoolId,
    gameId: row.game_id as GameId,
    areas: list(row.areas, 'game_versions.areas').map((area) =>
      oneOf(materialSupportAreas, area, 'game_versions.areas'),
    ),
    text: contentOf(row.content),
    studentIds: list(row.student_ids, 'game_versions.student_ids').map(
      (id) => String(id) as StudentId,
    ),
    sourceKey: row.source_key,
    approvedBy: row.approved_by as UserId,
    approvedAt: row.approved_at,
  }),
};
