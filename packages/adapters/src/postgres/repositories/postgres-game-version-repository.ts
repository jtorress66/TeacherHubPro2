import type { Kysely } from 'kysely';
import type { GameId, GameVersion, GameVersionId, SchoolId } from '@thp/domain';
import type { GameVersionRepository } from '@thp/ports';
import { gameVersionMapper } from '../mappers/game-version-mapper.ts';
import type { Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

export class PostgresGameVersionRepository implements GameVersionRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findById(schoolId: SchoolId, id: GameVersionId): Promise<GameVersion | null> {
    const row = await this.db
      .selectFrom('game_versions')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : gameVersionMapper.fromRow(row);
  }

  save(version: GameVersion): Promise<void> {
    return upsert(this.db, 'game_versions', gameVersionMapper.toRow(version));
  }

  async delete(schoolId: SchoolId, id: GameVersionId): Promise<void> {
    await this.db
      .deleteFrom('game_versions')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async listByGame(schoolId: SchoolId, gameId: GameId): Promise<readonly GameVersion[]> {
    const rows = await this.db
      .selectFrom('game_versions')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('game_id', '=', gameId)
      .orderBy('approved_at', 'asc')
      .orderBy('id')
      .execute();
    return rows.map(gameVersionMapper.fromRow);
  }
}
