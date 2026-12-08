import { sql, type Kysely } from 'kysely';

/** Yes-or-no questions a school asks families, and every answer they give (the record). */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('consent_requests')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id').onDelete('cascade'))
    .addColumn('class_id', 'text', (c) => c.references('classes.id').onDelete('cascade'))
    .addColumn('author_id', 'text', (c) => c.notNull())
    .addColumn('kind', 'text', (c) =>
      c.notNull().check(sql`kind IN ('permission', 'data_consent', 'ai_use', 'other')`),
    )
    .addColumn('title', 'text', (c) => c.notNull())
    .addColumn('details', 'text', (c) => c.notNull())
    .addColumn('due_date', 'date')
    .addColumn('posted_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('consent_requests_school')
    .on('consent_requests')
    .columns(['school_id', 'posted_at'])
    .execute();

  await db.schema
    .createTable('consent_answers')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id').onDelete('cascade'))
    .addColumn('request_id', 'text', (c) =>
      c.notNull().references('consent_requests.id').onDelete('cascade'),
    )
    .addColumn('student_id', 'text', (c) =>
      c.notNull().references('students.id').onDelete('cascade'),
    )
    .addColumn('decision', 'text', (c) =>
      c.notNull().check(sql`decision IN ('approved', 'declined')`),
    )
    .addColumn('signed_name', 'text', (c) => c.notNull())
    .addColumn('answered_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('consent_answers_request')
    .on('consent_answers')
    .columns(['school_id', 'request_id'])
    .execute();
  await db.schema
    .createIndex('consent_answers_student')
    .on('consent_answers')
    .columns(['school_id', 'student_id'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('consent_answers').execute();
  await db.schema.dropTable('consent_requests').execute();
}
