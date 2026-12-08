import { sql, type Kysely } from 'kysely';

/**
 * What families must agree to first, set by whoever runs the school. Both start off: student links
 * open without consent, and AI use does not depend on families.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('schools')
    .addColumn('student_links_need_consent', 'boolean', (c) => c.notNull().defaultTo(false))
    .addColumn('ai_use_rule', 'text', (c) =>
      c
        .notNull()
        .defaultTo('off')
        .check(sql`ai_use_rule IN ('off', 'opt_in', 'opt_out')`),
    )
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('schools')
    .dropColumn('ai_use_rule')
    .dropColumn('student_links_need_consent')
    .execute();
}
