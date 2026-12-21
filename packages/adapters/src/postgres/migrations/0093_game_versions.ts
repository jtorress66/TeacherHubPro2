import type { Kysely } from 'kysely';

/**
 * Learning-differences support, part 3: versions of a game a teacher approved for some students,
 * written for areas of need. Only the wording is stored (answers stay on the game), with the
 * roster IDs who play it and a fingerprint of the original's wording. Deleted with the game.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('game_versions')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('game_id', 'text', (c) => c.notNull().references('games.id').onDelete('cascade'))
    .addColumn('areas', 'jsonb', (c) => c.notNull())
    .addColumn('content', 'jsonb', (c) => c.notNull())
    .addColumn('student_ids', 'jsonb', (c) => c.notNull())
    .addColumn('source_key', 'text', (c) => c.notNull())
    .addColumn('approved_by', 'text', (c) => c.notNull().references('users.id'))
    .addColumn('approved_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('game_versions_game_idx')
    .on('game_versions')
    .columns(['school_id', 'game_id', 'approved_at'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('game_versions').execute();
}
