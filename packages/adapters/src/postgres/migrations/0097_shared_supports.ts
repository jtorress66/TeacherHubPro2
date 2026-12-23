import { sql, type Kysely } from 'kysely';

/**
 * Learning-differences support, part 5: which of a student's supports their teacher chose to show
 * the family. Nobody's are shared until a teacher chooses.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('student_profiles')
    .addColumn('shared_supports', 'jsonb', (c) => c.notNull().defaultTo(sql`'[]'::jsonb`))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.alterTable('student_profiles').dropColumn('shared_supports').execute();
}
