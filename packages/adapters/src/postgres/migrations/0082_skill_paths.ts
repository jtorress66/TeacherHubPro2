import { sql, type Kysely } from 'kysely';

/**
 * Learning paths from skills (TeacherHubPro 2.0 step 2.7): a path suggested from skill levels
 * keeps its kind (reteach, practice or stretch) and the standard codes it covers. Earlier paths
 * have no kind and no standards.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('learning_paths')
    .addColumn('focus', 'text', (c) => c.check(sql`focus in ('reteach', 'practice', 'stretch')`))
    .addColumn('standards', 'jsonb', (c) => c.notNull().defaultTo(sql`'[]'::jsonb`))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('learning_paths')
    .dropColumn('standards')
    .dropColumn('focus')
    .execute();
}
