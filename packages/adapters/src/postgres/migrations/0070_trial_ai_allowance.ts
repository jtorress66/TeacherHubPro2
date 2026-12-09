import type { Kysely } from 'kysely';

/** AI uses a school has spent during its free trial (25 allowed); paid plans ignore it. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('subscriptions')
    .addColumn('trial_ai_used', 'integer', (c) => c.notNull().defaultTo(0))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable('subscriptions').dropColumn('trial_ai_used').execute();
}
