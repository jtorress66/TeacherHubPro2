import { sql, type Kysely } from 'kysely';

/**
 * Learning-differences support, part 5: the supports a teacher turned on with a support plan, each
 * with the roster IDs it was turned on for. Earlier plans have none.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('support_plans')
    .addColumn('supports', 'jsonb', (c) => c.notNull().defaultTo(sql`'[]'::jsonb`))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable('support_plans').dropColumn('supports').execute();
}
