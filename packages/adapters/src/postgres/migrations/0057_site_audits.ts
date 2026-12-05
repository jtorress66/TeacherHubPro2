import type { Kysely } from 'kysely';

/**
 * The weekly site audit: the problems found on the public website's pages and how fast its main
 * pages load (PageSpeed Insights), one audit per day at most. Nothing about people.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('site_audits')
    .addColumn('day', 'date', (c) => c.primaryKey())
    .addColumn('fetched_at', 'timestamptz', (c) => c.notNull())
    .addColumn('sample', 'boolean', (c) => c.notNull())
    .addColumn('pages', 'jsonb', (c) => c.notNull())
    .addColumn('speed', 'jsonb', (c) => c.notNull())
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('site_audits').execute();
}
