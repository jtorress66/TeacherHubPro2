import type { Kysely } from 'kysely';

/** Visitors' sample schools: when each ends and how many of its AI tries it has used. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('sample_schools')
    .addColumn('school_id', 'text', (c) =>
      c.primaryKey().references('schools.id').onDelete('cascade'),
    )
    .addColumn('started_at', 'timestamptz', (c) => c.notNull())
    .addColumn('ends_at', 'timestamptz', (c) => c.notNull())
    .addColumn('ai_tries_used', 'integer', (c) => c.notNull().defaultTo(0))
    .execute();
  await db.schema
    .createIndex('sample_schools_ends')
    .on('sample_schools')
    .column('ends_at')
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('sample_schools').execute();
}
