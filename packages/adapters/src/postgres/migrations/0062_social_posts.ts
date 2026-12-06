import { sql, type Kysely } from 'kysely';

/**
 * Weekly social posts: the assistant's LinkedIn and YouTube drafts about the week's blog posts,
 * waiting for the founder to post (by hand) or dismiss each; and the week the last run drafted
 * for. Only website text; nothing about people.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('social_posts')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('week', 'date', (c) => c.notNull())
    .addColumn('channel', 'text', (c) => c.notNull().check(sql`channel in ('linkedin', 'youtube')`))
    .addColumn('locale', 'text', (c) => c.notNull())
    .addColumn('post_id', 'text', (c) => c.notNull())
    .addColumn('path', 'text', (c) => c.notNull())
    .addColumn('text', 'text', (c) => c.notNull())
    .addColumn('status', 'text', (c) =>
      c.notNull().check(sql`status in ('pending', 'posted', 'dismissed')`),
    )
    .addColumn('created_at', 'timestamptz', (c) => c.notNull())
    .addColumn('decided_at', 'timestamptz')
    .execute();
  await db.schema.createIndex('social_posts_week_idx').on('social_posts').column('week').execute();
  await db.schema
    .createTable('social_post_runs')
    .addColumn('id', 'integer', (c) => c.primaryKey().check(sql`id = 1`))
    .addColumn('last_week', 'date', (c) => c.notNull())
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('social_post_runs').execute();
  await db.schema.dropTable('social_posts').execute();
}
