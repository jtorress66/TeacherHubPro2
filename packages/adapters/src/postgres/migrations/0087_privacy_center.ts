import { sql, type Kysely } from 'kysely';

/** The roles as they stood before principals: the check this migration replaces, and restores. */
const rolesBefore = sql`role in ('teacher', 'school_admin', 'super_admin')`;

/**
 * The privacy center (TeacherHubPro 2.0 step 3.3): the view-only principal role, and the access
 * log of who opened which student's record, kept once per person, student and day. The lists
 * are written out here, not read from the domain, so this migration never changes once shipped.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await sql`alter table users drop constraint users_role_check`.execute(db);
  await sql`alter table users add constraint users_role_check
    check (role in ('teacher', 'principal', 'school_admin', 'super_admin'))`.execute(db);

  await db.schema
    .createTable('record_views')
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('viewer_id', 'text', (c) => c.notNull().references('users.id').onDelete('cascade'))
    .addColumn('student_id', 'text', (c) =>
      c.notNull().references('students.id').onDelete('cascade'),
    )
    .addColumn('class_id', 'text', (c) => c.notNull().references('classes.id').onDelete('cascade'))
    .addColumn('kind', 'text', (c) =>
      c
        .notNull()
        .check(sql`kind in ('student_record', 'learning_profile', 'support_plans', 'report_card')`),
    )
    .addColumn('day', 'date', (c) => c.notNull())
    .addColumn('opened_at', 'timestamptz', (c) => c.notNull())
    .addPrimaryKeyConstraint('record_views_pkey', ['school_id', 'viewer_id', 'student_id', 'day'])
    .execute();
  await db.schema
    .createIndex('record_views_school_idx')
    .on('record_views')
    .columns(['school_id', 'opened_at'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('record_views').execute();
  // A principal goes back to being a teacher: the role did not exist before.
  await sql`update users set role = 'teacher' where role = 'principal'`.execute(db);
  await sql`alter table users drop constraint users_role_check`.execute(db);
  await sql`alter table users add constraint users_role_check check (${rolesBefore})`.execute(db);
}
