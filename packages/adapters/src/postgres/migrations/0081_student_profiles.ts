import type { Kysely } from 'kysely';

/**
 * Learning profiles (TeacherHubPro 2.0 step 2.6): what helps each student learn and their
 * optional interests, as their teacher set them. One row per student; gone with the student.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('student_profiles')
    .addColumn('id', 'text', (c) => c.primaryKey().references('students.id').onDelete('cascade'))
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('supports', 'jsonb', (c) => c.notNull())
    .addColumn('interests', 'jsonb', (c) => c.notNull())
    .addColumn('updated_at', 'timestamptz')
    .execute();
  await db.schema
    .createIndex('student_profiles_school_idx')
    .on('student_profiles')
    .column('school_id')
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('student_profiles').execute();
}
