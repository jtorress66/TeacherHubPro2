import { sql, type Kysely } from 'kysely';

/**
 * The blog has its own Homeschooling topic: the articles and printables written for families who
 * teach at home, known by their English address, move to it. Their addresses stay the same.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`
    update blog_posts
    set category = 'homeschooling'
    where id in (
      select post_id from blog_translations where locale = 'en' and slug like '%homeschool%'
    )
  `.execute(db);
}

/** Most of them were under Families. */
export async function down(db: Kysely<unknown>): Promise<void> {
  await sql`update blog_posts set category = 'families' where category = 'homeschooling'`.execute(
    db,
  );
}
