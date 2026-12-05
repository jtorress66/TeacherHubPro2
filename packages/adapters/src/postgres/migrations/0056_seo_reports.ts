import { sql, type Kysely } from 'kysely';

/**
 * SEO data: each search engine's numbers for the website as collected on a day (Google Search
 * Console, Bing Webmaster Tools), or why they could not be collected. Nothing about people.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('seo_reports')
    .addColumn('source', 'text', (c) => c.notNull().check(sql`source in ('google', 'bing')`))
    .addColumn('day', 'date', (c) => c.notNull())
    .addColumn('fetched_at', 'timestamptz', (c) => c.notNull())
    .addColumn('sample', 'boolean', (c) => c.notNull())
    .addColumn('result', 'jsonb', (c) => c.notNull())
    .addPrimaryKeyConstraint('seo_reports_pkey', ['source', 'day'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('seo_reports').execute();
}
