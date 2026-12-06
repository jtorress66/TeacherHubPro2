import { sql, type Kysely } from 'kysely';

/**
 * The founder's inbox: emails from leads and customers, forwarded from the team's mailbox, each
 * with the assistant's draft reply (none for one that may be about a student) and the reply sent.
 * Email from anyone else is never stored.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('inbox_messages')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('provider_id', 'text', (c) => c.notNull().unique())
    .addColumn('from_email', 'text', (c) => c.notNull())
    .addColumn('from_name', 'text', (c) => c.notNull())
    .addColumn('sender', 'text', (c) => c.notNull().check(sql`sender in ('lead', 'customer')`))
    .addColumn('subject', 'text', (c) => c.notNull())
    .addColumn('body', 'text', (c) => c.notNull())
    .addColumn('message_id', 'text')
    .addColumn('received_at', 'timestamptz', (c) => c.notNull())
    .addColumn('status', 'text', (c) =>
      c.notNull().check(sql`status in ('flagged', 'waiting', 'drafted', 'replied', 'dismissed')`),
    )
    .addColumn('draft_language', 'text')
    .addColumn('draft_subject', 'text')
    .addColumn('draft_body', 'text')
    .addColumn('reply_language', 'text')
    .addColumn('reply_subject', 'text')
    .addColumn('reply_body', 'text')
    .addColumn('replied_at', 'timestamptz')
    .addColumn('closed_at', 'timestamptz')
    .execute();
  await db.schema
    .createIndex('inbox_messages_status_idx')
    .on('inbox_messages')
    .column('status')
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('inbox_messages').execute();
}
