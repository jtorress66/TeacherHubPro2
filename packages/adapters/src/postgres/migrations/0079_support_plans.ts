import { sql, type Kysely } from 'kysely';

/**
 * Support plans a teacher approved for a skill group on one standard (TeacherHubPro 2.0): the
 * plan's parts, the review date, and the roster IDs in the group when it was approved.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('support_plans')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('class_id', 'text', (c) => c.notNull().references('classes.id').onDelete('cascade'))
    .addColumn('teacher_id', 'text', (c) => c.notNull().references('users.id'))
    .addColumn('standard', 'text', (c) => c.notNull())
    .addColumn('level', 'text', (c) =>
      c.notNull().check(sql`level in ('reteach', 'practice', 'demonstrated')`),
    )
    .addColumn('students', 'jsonb', (c) => c.notNull())
    .addColumn('goal', 'text', (c) => c.notNull())
    .addColumn('strategy', 'text', (c) => c.notNull())
    .addColumn('activities', 'jsonb', (c) => c.notNull())
    .addColumn('materials', 'jsonb', (c) => c.notNull())
    .addColumn('follow_up_check', 'text', (c) => c.notNull())
    .addColumn('review_date', 'date', (c) => c.notNull())
    .addColumn('approved_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('support_plans_class_idx')
    .on('support_plans')
    .columns(['school_id', 'class_id', 'approved_at'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('support_plans').execute();
}
