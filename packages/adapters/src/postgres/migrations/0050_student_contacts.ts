import type { Kysely } from 'kysely';

/** Each student's guardians and emergency contacts (nothing medical). Deleted with the student. */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('student_contacts')
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('student_id', 'text', (c) =>
      c.notNull().references('students.id').onDelete('cascade'),
    )
    .addColumn('guardians', 'jsonb', (c) => c.notNull())
    .addColumn('emergency', 'jsonb', (c) => c.notNull())
    .addColumn('updated_at', 'timestamptz', (c) => c.notNull())
    .addPrimaryKeyConstraint('student_contacts_pkey', ['school_id', 'student_id'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('student_contacts').execute();
}
