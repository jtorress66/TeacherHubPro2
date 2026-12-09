import { sql, type Kysely } from 'kysely';
import { schoolNameKey } from '@thp/domain';

/**
 * Each school's name as names are compared (no capitals, accents or punctuation), so the app can
 * find quickly whether another school already uses a name.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .alterTable('schools')
    .addColumn('name_key', 'text', (c) => c.notNull().defaultTo(''))
    .execute();
  const rows = await sql<{ id: string; name: string }>`SELECT id, name FROM schools`.execute(db);
  for (const row of rows.rows) {
    await sql`UPDATE schools SET name_key = ${schoolNameKey(row.name)} WHERE id = ${row.id}`.execute(
      db,
    );
  }
  await db.schema.createIndex('schools_name_key_idx').on('schools').column('name_key').execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropIndex('schools_name_key_idx').execute();
  await db.schema.alterTable('schools').dropColumn('name_key').execute();
}
