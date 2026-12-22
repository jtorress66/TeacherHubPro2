import type { Kysely } from 'kysely';

/**
 * Learning-differences support, part 4: what a teacher saw a student do, from a fixed list, with
 * what they tried. Private to the teacher who wrote it, and deleted with the student.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('observations')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('student_id', 'text', (c) =>
      c.notNull().references('students.id').onDelete('cascade'),
    )
    .addColumn('author_id', 'text', (c) => c.notNull().references('users.id').onDelete('cascade'))
    .addColumn('seen_on', 'date', (c) => c.notNull())
    .addColumn('sightings', 'jsonb', (c) => c.notNull())
    .addColumn('setting', 'text')
    .addColumn('detail', 'text')
    .addColumn('tried', 'text')
    .addColumn('helped', 'text')
    .addColumn('written_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('observations_author_idx')
    .on('observations')
    .columns(['school_id', 'student_id', 'author_id', 'seen_on'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('observations').execute();
}
