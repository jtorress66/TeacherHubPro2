import { sql, type Kysely } from 'kysely';

/**
 * The shared library (TeacherHubPro 2.0 step 4.1): frozen copies of teachers' plans, games,
 * rubrics and projects, shared with their school or (after the owner's review) every teacher,
 * and teachers' reports on them. A share holds no class, student or grade.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('shared_resources')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('teacher_id', 'text', (c) => c.notNull().references('users.id').onDelete('cascade'))
    .addColumn('author_name', 'text', (c) => c.notNull())
    .addColumn('source_id', 'text', (c) => c.notNull())
    .addColumn('kind', 'text', (c) => c.notNull())
    .addColumn('title', 'text', (c) => c.notNull())
    .addColumn('summary', 'text')
    .addColumn('search_text', 'text', (c) => c.notNull())
    .addColumn('subject', 'text')
    .addColumn('grade', 'text')
    .addColumn('language', 'text', (c) => c.notNull())
    .addColumn('standards', 'jsonb', (c) => c.notNull())
    .addColumn('audience', 'text', (c) => c.notNull())
    .addColumn('status', 'text', (c) => c.notNull())
    .addColumn('review_note', 'text')
    .addColumn('content', 'jsonb', (c) => c.notNull())
    .addColumn('copies', 'integer', (c) => c.notNull().defaultTo(0))
    .addColumn('created_at', 'timestamptz', (c) => c.notNull())
    .addColumn('updated_at', 'timestamptz', (c) => c.notNull())
    .addColumn('reviewed_at', 'timestamptz')
    .addUniqueConstraint('shared_resources_source_unique', ['school_id', 'source_id'])
    .addCheckConstraint('shared_resources_copies_check', sql`copies >= 0`)
    .execute();
  await db.schema
    .createIndex('shared_resources_teacher_idx')
    .on('shared_resources')
    .columns(['school_id', 'teacher_id'])
    .execute();
  await db.schema
    .createIndex('shared_resources_library_idx')
    .on('shared_resources')
    .columns(['status', 'audience', 'created_at'])
    .execute();
  await db.schema
    .createTable('shared_resource_reports')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('resource_id', 'text', (c) =>
      c.notNull().references('shared_resources.id').onDelete('cascade'),
    )
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('reporter_id', 'text', (c) => c.notNull().references('users.id').onDelete('cascade'))
    .addColumn('reason', 'text', (c) => c.notNull())
    .addColumn('note', 'text')
    .addColumn('created_at', 'timestamptz', (c) => c.notNull())
    .addUniqueConstraint('shared_resource_reports_once', ['resource_id', 'reporter_id'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('shared_resource_reports').execute();
  await db.schema.dropTable('shared_resources').execute();
}
