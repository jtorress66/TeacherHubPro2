import { sql, type Kysely } from 'kysely';

/**
 * Outreach letters: the assistant's draft of the founder's letter to a lead, edited and sent by
 * the founder (or dismissed). Removed with the lead.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('outreach_letters')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('lead_id', 'text', (c) => c.notNull().references('leads.id').onDelete('cascade'))
    .addColumn('status', 'text', (c) =>
      c.notNull().check(sql`status in ('drafting', 'drafted', 'failed', 'sent', 'dismissed')`),
    )
    .addColumn('language', 'text', (c) => c.notNull())
    .addColumn('subject', 'text', (c) => c.notNull())
    .addColumn('body', 'text', (c) => c.notNull())
    .addColumn('created_at', 'timestamptz', (c) => c.notNull())
    .addColumn('closed_at', 'timestamptz')
    .execute();
  await db.schema
    .createIndex('outreach_letters_lead_idx')
    .on('outreach_letters')
    .columns(['lead_id', 'created_at'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('outreach_letters').execute();
}
