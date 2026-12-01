import type { Kysely } from 'kysely';

/** The school's welcome message on the online application, in Spanish. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable('admission_settings').addColumn('welcome_es', 'text').execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable('admission_settings').dropColumn('welcome_es').execute();
}
