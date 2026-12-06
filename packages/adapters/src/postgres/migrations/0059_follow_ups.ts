import { sql, type Kysely } from 'kysely';

/**
 * The automatic emails to leads and new accounts: which ones each lead got (with the hash of a
 * check-in's unsubscribe link token), the addresses that unsubscribed, and the super admin's
 * on/off switch (off until they turn it on).
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('lead_follow_ups')
    .addColumn('lead_id', 'text', (c) => c.notNull().references('leads.id').onDelete('cascade'))
    .addColumn('kind', 'text', (c) =>
      c
        .notNull()
        .check(
          sql`kind in ('lead_thanks', 'lead_follow_up', 'welcome', 'trial_check_in', 'after_trial')`,
        ),
    )
    .addColumn('sent_at', 'timestamptz', (c) => c.notNull())
    .addColumn('unsubscribe_token_hash', 'text', (c) => c.unique())
    .addPrimaryKeyConstraint('lead_follow_ups_pkey', ['lead_id', 'kind'])
    .execute();
  await db.schema
    .createTable('email_opt_outs')
    .addColumn('email', 'text', (c) => c.primaryKey())
    .addColumn('opted_out_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createTable('follow_up_settings')
    .addColumn('id', 'integer', (c) => c.primaryKey().check(sql`id = 1`))
    .addColumn('enabled', 'boolean', (c) => c.notNull())
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('follow_up_settings').execute();
  await db.schema.dropTable('email_opt_outs').execute();
  await db.schema.dropTable('lead_follow_ups').execute();
}
