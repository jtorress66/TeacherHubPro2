import type { Kysely } from 'kysely';

/**
 * Learning-differences support, part 2: versions of an assignment a teacher approved for some
 * students, written for areas of need. Only the wording is stored (answers stay on the
 * assignment), with the roster IDs who see it and a fingerprint of the original's wording.
 * Deleted with the assignment.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('assignment_versions')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('assignment_id', 'text', (c) =>
      c.notNull().references('assignments.id').onDelete('cascade'),
    )
    .addColumn('areas', 'jsonb', (c) => c.notNull())
    .addColumn('content', 'jsonb', (c) => c.notNull())
    .addColumn('student_ids', 'jsonb', (c) => c.notNull())
    .addColumn('source_key', 'text', (c) => c.notNull())
    .addColumn('approved_by', 'text', (c) => c.notNull().references('users.id'))
    .addColumn('approved_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('assignment_versions_assignment_idx')
    .on('assignment_versions')
    .columns(['school_id', 'assignment_id', 'approved_at'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('assignment_versions').execute();
}
