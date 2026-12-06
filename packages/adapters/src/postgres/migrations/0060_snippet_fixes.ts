import { sql, type Kysely } from 'kysely';

/**
 * The SEO agent's drafts: better search titles and descriptions for published blog posts and
 * free resources, waiting for a super admin to use or dismiss each one; and the day of the audit
 * the last weekly run drafted for. Only website text; nothing about people.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('snippet_fixes')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('post_id', 'text', (c) => c.notNull())
    .addColumn('locale', 'text', (c) => c.notNull())
    .addColumn('path', 'text', (c) => c.notNull())
    .addColumn('current_title', 'text', (c) => c.notNull())
    .addColumn('current_description', 'text', (c) => c.notNull())
    .addColumn('title', 'text', (c) => c.notNull())
    .addColumn('description', 'text', (c) => c.notNull())
    .addColumn('why', 'text', (c) => c.notNull())
    .addColumn('reasons', sql`text[]`, (c) => c.notNull())
    .addColumn('status', 'text', (c) =>
      c.notNull().check(sql`status in ('pending', 'applied', 'dismissed')`),
    )
    .addColumn('created_at', 'timestamptz', (c) => c.notNull())
    .addColumn('decided_at', 'timestamptz')
    .execute();
  await db.schema
    .createIndex('snippet_fixes_status_idx')
    .on('snippet_fixes')
    .column('status')
    .execute();
  await db.schema
    .createTable('snippet_fix_runs')
    .addColumn('id', 'integer', (c) => c.primaryKey().check(sql`id = 1`))
    .addColumn('last_audit_day', 'date', (c) => c.notNull())
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('snippet_fix_runs').execute();
  await db.schema.dropTable('snippet_fixes').execute();
}
