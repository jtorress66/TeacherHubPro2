import type { Kysely } from 'kysely';

/** The weeks whose numbers were emailed to the founder on Monday, so each goes out once. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('health_reports')
    .addColumn('week', 'date', (c) => c.primaryKey())
    .addColumn('sent_at', 'timestamptz', (c) => c.notNull())
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('health_reports').execute();
}
