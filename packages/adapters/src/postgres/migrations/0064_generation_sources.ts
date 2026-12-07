import { sql, type Kysely } from 'kysely';

/**
 * "Add sources" on AI Assistant content: the trusted pages found for each piece of content
 * (removed with it), and the pages found for a topic, shared by every teacher who asks for the
 * same one. Links and titles of public websites only; nothing about students.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('generation_sources')
    .addColumn('generation_id', 'text', (c) =>
      c.primaryKey().references('ai_generations.id').onDelete('cascade'),
    )
    .addColumn('school_id', 'text', (c) => c.notNull())
    .addColumn('teacher_id', 'text', (c) => c.notNull())
    .addColumn('status', 'text', (c) =>
      c.notNull().check(sql`status in ('finding', 'found', 'failed')`),
    )
    .addColumn('sources', 'jsonb', (c) => c.notNull())
    .addColumn('unconfirmed', 'jsonb', (c) => c.notNull())
    .addColumn('fresh', 'boolean', (c) => c.notNull())
    .addColumn('created_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('generation_sources_teacher_idx')
    .on('generation_sources')
    .columns(['teacher_id', 'created_at'])
    .execute();
  await db.schema
    .createTable('source_cache')
    .addColumn('key', 'text', (c) => c.primaryKey())
    .addColumn('sources', 'jsonb', (c) => c.notNull())
    .addColumn('found_at', 'timestamptz', (c) => c.notNull())
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('source_cache').execute();
  await db.schema.dropTable('generation_sources').execute();
}
