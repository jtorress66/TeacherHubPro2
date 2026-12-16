import type { Kysely } from 'kysely';

/** Whether a school sees the TeacherHubPro 2.0 screens first (a pilot school); off for all. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('schools')
    .addColumn('preview_enabled', 'boolean', (c) => c.notNull().defaultTo(false))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable('schools').dropColumn('preview_enabled').execute();
}
