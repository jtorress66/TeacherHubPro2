import { sql, type Kysely } from 'kysely';

/**
 * The blog's content plan: who started each post (a super admin or the assistant), when an
 * approved post goes out, and the one plan row (publishing days and hour, languages, and the
 * last day the assistant filled the week of drafts).
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('blog_posts')
    .addColumn('origin', 'text', (c) =>
      c
        .notNull()
        .defaultTo('editor')
        .check(sql`origin in ('editor', 'assistant')`),
    )
    .addColumn('scheduled_for', 'timestamptz')
    .execute();
  await db.schema
    .createTable('blog_plan')
    .addColumn('id', 'integer', (c) => c.primaryKey().check(sql`id = 1`))
    .addColumn('enabled', 'boolean', (c) => c.notNull())
    .addColumn('days', sql`text[]`, (c) => c.notNull())
    .addColumn('hour', 'integer', (c) => c.notNull().check(sql`hour between 0 and 23`))
    .addColumn('language', 'text', (c) => c.notNull())
    .addColumn('translate_to', sql`text[]`, (c) => c.notNull())
    .addColumn('last_filled_day', 'text')
    .addColumn('fill_requested', 'boolean', (c) => c.notNull().defaultTo(false))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('blog_plan').execute();
  await db.schema
    .alterTable('blog_posts')
    .dropColumn('scheduled_for')
    .dropColumn('origin')
    .execute();
}
