import { sql, type Kysely } from 'kysely';

/**
 * Typed, slider and poll questions in live games: what a student typed (shown only to the
 * teacher after the game, and deleted with the session), a slider's number, and whether the
 * answer counts (a poll vote does not). Earlier answers were all scored choices.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('live_answers')
    .addColumn('text', 'text', (c) => c.check(sql`char_length(text) <= 100`))
    .addColumn('value', 'double precision')
    .addColumn('scored', 'boolean', (c) => c.notNull().defaultTo(true))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('live_answers')
    .dropColumn('scored')
    .dropColumn('value')
    .dropColumn('text')
    .execute();
}
