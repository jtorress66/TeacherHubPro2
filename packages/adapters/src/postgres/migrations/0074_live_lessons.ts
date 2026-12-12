import { sql, type Kysely } from 'kysely';

/**
 * Live lessons: a presentation shown to a class whose students join with a PIN and answer its
 * activity slides on their own devices. The slides are copied when the lesson starts. A drawing
 * is stored as stroke numbers in `answer`, never as a picture.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('lesson_sessions')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('teacher_id', 'text', (c) => c.notNull().references('users.id'))
    .addColumn('presentation_id', 'text', (c) =>
      c.references('presentations.id').onDelete('set null'),
    )
    .addColumn('class_id', 'text', (c) => c.notNull().references('classes.id').onDelete('cascade'))
    .addColumn('title', 'text', (c) => c.notNull())
    .addColumn('theme', 'text', (c) => c.notNull())
    .addColumn('language', 'text')
    .addColumn('slides', 'jsonb', (c) => c.notNull())
    .addColumn('pin', 'text', (c) => c.notNull())
    .addColumn('status', 'text', (c) => c.notNull())
    .addColumn('current', 'integer', (c) => c.notNull())
    .addColumn('locked', 'boolean', (c) => c.notNull())
    .addColumn('show_results', 'boolean', (c) => c.notNull())
    .addColumn('show_names', 'boolean', (c) => c.notNull())
    .addColumn('created_at', 'timestamptz', (c) => c.notNull())
    .addColumn('ended_at', 'timestamptz')
    .addCheckConstraint('lesson_sessions_status_check', sql`status in ('lobby', 'live', 'ended')`)
    .addCheckConstraint('lesson_sessions_pin_check', sql`pin ~ '^[0-9]{6}$'`)
    .addCheckConstraint('lesson_sessions_current_check', sql`current >= 0`)
    .execute();
  await sql`create unique index lesson_sessions_open_pin_key on lesson_sessions (pin) where status <> 'ended'`.execute(
    db,
  );
  await db.schema
    .createIndex('lesson_sessions_presentation_idx')
    .on('lesson_sessions')
    .columns(['school_id', 'presentation_id', 'created_at'])
    .execute();

  await db.schema
    .createTable('lesson_participants')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('session_id', 'text', (c) =>
      c.notNull().references('lesson_sessions.id').onDelete('cascade'),
    )
    .addColumn('student_id', 'text', (c) =>
      c.notNull().references('students.id').onDelete('cascade'),
    )
    .addColumn('first_name', 'text', (c) => c.notNull())
    .addColumn('token_hash', 'text', (c) => c.notNull())
    .addColumn('joined_at', 'timestamptz', (c) => c.notNull())
    .addColumn('removed_at', 'timestamptz')
    .execute();
  await sql`create unique index lesson_participants_active_student_key on lesson_participants (session_id, student_id) where removed_at is null`.execute(
    db,
  );

  await db.schema
    .createTable('lesson_responses')
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('session_id', 'text', (c) =>
      c.notNull().references('lesson_sessions.id').onDelete('cascade'),
    )
    .addColumn('participant_id', 'text', (c) =>
      c.notNull().references('lesson_participants.id').onDelete('cascade'),
    )
    .addColumn('slide', 'integer', (c) => c.notNull())
    .addColumn('answer', 'jsonb', (c) => c.notNull())
    .addColumn('hidden', 'boolean', (c) => c.notNull())
    .addColumn('answered_at', 'timestamptz', (c) => c.notNull())
    .addPrimaryKeyConstraint('lesson_responses_pkey', ['session_id', 'participant_id', 'slide'])
    .addCheckConstraint('lesson_responses_slide_check', sql`slide >= 0`)
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('lesson_responses').execute();
  await db.schema.dropTable('lesson_participants').execute();
  await db.schema.dropTable('lesson_sessions').execute();
}
