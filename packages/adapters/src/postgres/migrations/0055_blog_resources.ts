import { sql, type Kysely } from 'kysely';

/**
 * Free resources and photo credits: whether a post is an article or a free resource, who made
 * its cover photo, and the days the content plan publishes resources on (every weekday until a
 * super admin changes them).
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('blog_posts')
    .addColumn('kind', 'text', (c) =>
      c
        .notNull()
        .defaultTo('article')
        .check(sql`kind in ('article', 'resource')`),
    )
    .addColumn('image_credit', 'text', (c) => c.notNull().defaultTo(''))
    .execute();
  await db.schema
    .alterTable('blog_plan')
    .addColumn('resource_days', sql`text[]`, (c) =>
      c.notNull().defaultTo(sql`'{Mon,Tue,Wed,Thu,Fri}'`),
    )
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable('blog_plan').dropColumn('resource_days').execute();
  await db.schema.alterTable('blog_posts').dropColumn('image_credit').dropColumn('kind').execute();
}
