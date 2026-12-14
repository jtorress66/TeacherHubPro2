import type { Kysely } from 'kysely';
import type { ClassId, GameHomework, GameHomeworkId, GameId, SchoolId } from '@thp/domain';
import type { GameHomeworkRepository } from '@thp/ports';
import { gameHomeworkMapper } from '../mappers/game-mappers.ts';
import type { Database } from '../schema.ts';
import { upsert } from '../upsert.ts';

export class PostgresGameHomeworkRepository implements GameHomeworkRepository {
  constructor(private readonly db: Kysely<Database>) {}

  async findById(schoolId: SchoolId, id: GameHomeworkId): Promise<GameHomework | null> {
    const row = await this.db
      .selectFrom('game_homework')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .executeTakeFirst();
    return row === undefined ? null : gameHomeworkMapper.fromRow(row);
  }

  save(homework: GameHomework): Promise<void> {
    return upsert(this.db, 'game_homework', gameHomeworkMapper.toRow(homework));
  }

  async listByGame(schoolId: SchoolId, gameId: GameId): Promise<readonly GameHomework[]> {
    const rows = await this.db
      .selectFrom('game_homework')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('game_id', '=', gameId)
      .orderBy('assigned_at', 'desc')
      .orderBy('id')
      .execute();
    return rows.map(gameHomeworkMapper.fromRow);
  }

  async listByClass(schoolId: SchoolId, classId: ClassId): Promise<readonly GameHomework[]> {
    const rows = await this.db
      .selectFrom('game_homework')
      .selectAll()
      .where('school_id', '=', schoolId)
      .where('class_id', '=', classId)
      .orderBy('due_at')
      .orderBy('id')
      .execute();
    return rows.map(gameHomeworkMapper.fromRow);
  }

  async delete(schoolId: SchoolId, id: GameHomeworkId): Promise<void> {
    await this.db
      .deleteFrom('game_homework')
      .where('school_id', '=', schoolId)
      .where('id', '=', id)
      .execute();
  }

  async deleteByGame(schoolId: SchoolId, gameId: GameId): Promise<void> {
    await this.db
      .deleteFrom('game_homework')
      .where('school_id', '=', schoolId)
      .where('game_id', '=', gameId)
      .execute();
  }
}
