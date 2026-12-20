import type { Kysely } from 'kysely';

/**
 * Learning-differences support, part 1: whether students whose teacher chose spoken answers may
 * speak instead of type. Off for every school until whoever runs it turns it on, because the
 * browser sends the voice to its own speech service.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('schools')
    .addColumn('spoken_answers_enabled', 'boolean', (c) => c.notNull().defaultTo(false))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable('schools').dropColumn('spoken_answers_enabled').execute();
}
