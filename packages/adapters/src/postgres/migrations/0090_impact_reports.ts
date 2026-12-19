import type { Kysely } from 'kysely';

/**
 * Verified impact reports (TeacherHubPro 2.0 step 4.2): a school's results over a period,
 * frozen when published and sealed with a SHA-256 fingerprint. Counts only: no student is named.
 * A share link is kept only as the hash of its token, and stops working when it expires.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('impact_reports')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('content', 'jsonb', (c) => c.notNull())
    .addColumn('published_at', 'timestamptz', (c) => c.notNull())
    .addColumn('fingerprint', 'text', (c) => c.notNull())
    .addColumn('summary', 'text')
    .addColumn('in_totals', 'boolean', (c) => c.notNull().defaultTo(false))
    .addColumn('share_token_hash', 'text', (c) => c.unique())
    .addColumn('share_expires_at', 'timestamptz')
    .addColumn('updated_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('impact_reports_school_idx')
    .on('impact_reports')
    .columns(['school_id', 'published_at'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('impact_reports').execute();
}
