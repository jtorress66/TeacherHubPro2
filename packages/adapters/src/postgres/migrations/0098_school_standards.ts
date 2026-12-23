import type { Kysely } from 'kysely';

/**
 * Curriculum frameworks, step 4.3A: the official standards list a school's AI forms start on.
 * Every school keeps Common Core until it chooses another. Not limited by a check, since lists are
 * added over time; the app refuses a list it does not hold.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('schools')
    .addColumn('standards_list', 'text', (c) => c.notNull().defaultTo('common_core'))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable('schools').dropColumn('standards_list').execute();
}
