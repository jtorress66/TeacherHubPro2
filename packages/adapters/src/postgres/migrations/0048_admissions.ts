import { sql, type Kysely } from 'kysely';

/** Each school's online application settings, and the applications families send. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('admission_settings')
    .addColumn('school_id', 'text', (c) =>
      c.primaryKey().references('schools.id').onDelete('cascade'),
    )
    .addColumn('enabled', 'boolean', (c) => c.notNull())
    .addColumn('code', 'text', (c) => c.notNull().unique())
    .addColumn('grades', 'jsonb', (c) => c.notNull())
    .addColumn('school_years', 'jsonb', (c) => c.notNull())
    .addColumn('welcome', 'text')
    .addColumn('updated_at', 'timestamptz', (c) => c.notNull())
    .execute();

  await db.schema
    .createTable('applications')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id').onDelete('cascade'))
    .addColumn('status', 'text', (c) =>
      c.notNull().check(sql`status IN ('new', 'in_review', 'accepted', 'declined')`),
    )
    // The family's answers (guardians, address, students and the rest), kept together.
    .addColumn('answers', 'jsonb', (c) => c.notNull())
    .addColumn('language', 'text', (c) => c.notNull())
    .addColumn('submitted_at', 'timestamptz', (c) => c.notNull())
    .addColumn('decided_at', 'timestamptz')
    .addColumn('staff_notes', 'text')
    .execute();
  await db.schema
    .createIndex('applications_school_submitted')
    .on('applications')
    .columns(['school_id', 'submitted_at'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('applications').execute();
  await db.schema.dropTable('admission_settings').execute();
}
