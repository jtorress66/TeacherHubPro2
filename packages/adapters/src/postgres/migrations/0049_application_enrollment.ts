import type { Kysely } from 'kysely';

/** When an application's children were enrolled, which decides when it is deleted. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable('applications').addColumn('enrolled_at', 'timestamptz').execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable('applications').dropColumn('enrolled_at').execute();
}
