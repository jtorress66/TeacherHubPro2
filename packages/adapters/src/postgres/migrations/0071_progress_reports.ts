import type { Kysely } from 'kysely';

/**
 * Progress reports sent to families: a copy of each student's report card when it was sent, and
 * the name the family typed to sign that they read it.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('progress_reports')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('batch_id', 'text', (c) => c.notNull())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id').onDelete('cascade'))
    .addColumn('class_id', 'text', (c) => c.notNull().references('classes.id').onDelete('cascade'))
    .addColumn('student_id', 'text', (c) =>
      c.notNull().references('students.id').onDelete('cascade'),
    )
    .addColumn('author_id', 'text', (c) => c.notNull())
    .addColumn('title', 'text', (c) => c.notNull())
    .addColumn('snapshot', 'jsonb', (c) => c.notNull())
    .addColumn('sent_at', 'timestamptz', (c) => c.notNull())
    .addColumn('signed_name', 'text')
    .addColumn('signed_at', 'timestamptz')
    .execute();
  await db.schema
    .createIndex('progress_reports_class')
    .on('progress_reports')
    .columns(['school_id', 'class_id', 'sent_at'])
    .execute();
  await db.schema
    .createIndex('progress_reports_student')
    .on('progress_reports')
    .columns(['school_id', 'student_id'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('progress_reports').execute();
}
