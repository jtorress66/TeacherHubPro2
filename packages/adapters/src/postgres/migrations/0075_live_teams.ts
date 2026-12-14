import { sql, type Kysely } from 'kysely';

/**
 * Team play in live games: how many teams a session has (none when everyone plays for
 * themselves) and the team each player was put on when they joined.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('live_sessions')
    .addColumn('team_count', 'integer', (c) => c.check(sql`team_count between 2 and 6`))
    .execute();
  await db.schema
    .alterTable('live_players')
    .addColumn('team', 'integer', (c) => c.check(sql`team >= 0`))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable('live_players').dropColumn('team').execute();
  await db.schema.alterTable('live_sessions').dropColumn('team_count').execute();
}
