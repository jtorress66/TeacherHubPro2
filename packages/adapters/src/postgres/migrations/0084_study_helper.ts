import { sql, type Kysely } from 'kysely';

/**
 * The study helper (TeacherHubPro 2.0 step 2.9): each class's switch, daily limit and the
 * students it is turned off for; and every question a student asked with the helper's reply,
 * kept a year for the teacher to read. Both go with the class, and questions with the student.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('study_helper_settings')
    .addColumn('class_id', 'text', (c) =>
      c.primaryKey().references('classes.id').onDelete('cascade'),
    )
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('enabled', 'boolean', (c) => c.notNull())
    .addColumn('daily_limit', 'integer', (c) =>
      c.notNull().check(sql`daily_limit between 1 and 20`),
    )
    .addColumn('off_students', 'jsonb', (c) => c.notNull())
    .addColumn('time_zone', 'text', (c) => c.notNull())
    .addColumn('updated_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('study_helper_settings_school_idx')
    .on('study_helper_settings')
    .column('school_id')
    .execute();

  await db.schema
    .createTable('study_helper_turns')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('class_id', 'text', (c) => c.notNull().references('classes.id').onDelete('cascade'))
    .addColumn('student_id', 'text', (c) =>
      c.notNull().references('students.id').onDelete('cascade'),
    )
    .addColumn('standard', 'text', (c) => c.notNull())
    .addColumn('message', 'text', (c) => c.notNull())
    .addColumn('language', 'text', (c) => c.notNull())
    .addColumn('status', 'text', (c) => c.notNull())
    .addColumn('kind', 'text')
    .addColumn('reply', 'text')
    .addColumn('claimed', 'boolean', (c) => c.notNull().defaultTo(false))
    .addColumn('created_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('study_helper_turns_student_idx')
    .on('study_helper_turns')
    .columns(['school_id', 'student_id', 'created_at'])
    .execute();
  await db.schema
    .createIndex('study_helper_turns_class_idx')
    .on('study_helper_turns')
    .columns(['school_id', 'class_id'])
    .execute();
  await db.schema
    .createIndex('study_helper_turns_waiting_idx')
    .on('study_helper_turns')
    .column('created_at')
    .where(sql.ref('status'), '=', 'pending')
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('study_helper_turns').execute();
  await db.schema.dropTable('study_helper_settings').execute();
}
