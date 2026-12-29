import { sql, type Kysely } from 'kysely';

/**
 * Courses: units of lessons a teacher builds and shares with classes. Each lesson is its own row,
 * so changing the outline never touches what is written in a lesson. Students' finished lessons go
 * with the student, the lesson and the course. `course_ai_uses` counts the AI illustrations and
 * source searches each teacher asked for, for the monthly limits.
 */
export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable('courses')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('teacher_id', 'text', (c) => c.notNull().references('users.id'))
    .addColumn('title', 'text', (c) => c.notNull())
    .addColumn('description', 'text')
    .addColumn('subject', 'text', (c) => c.notNull())
    .addColumn('grade', 'text', (c) => c.notNull())
    .addColumn('language', 'text', (c) => c.notNull())
    .addColumn('standards_list', 'text', (c) => c.notNull())
    .addColumn('standards_course', 'text')
    .addColumn('in_order', 'boolean', (c) => c.notNull())
    .addColumn('units', 'jsonb', (c) => c.notNull())
    .addColumn('created_at', 'timestamptz', (c) => c.notNull())
    .addColumn('updated_at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('courses_teacher_idx')
    .on('courses')
    .columns(['school_id', 'teacher_id', 'updated_at'])
    .execute();

  await db.schema
    .createTable('course_lessons')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('course_id', 'text', (c) => c.notNull().references('courses.id').onDelete('cascade'))
    .addColumn('content', 'jsonb', (c) => c.notNull())
    .addColumn('ready', 'boolean', (c) => c.notNull())
    .addColumn('by_ai', 'boolean', (c) => c.notNull())
    .addColumn('writing', 'text', (c) =>
      c.notNull().check(sql`writing in ('none', 'working', 'failed')`),
    )
    .addColumn('writing_since', 'timestamptz')
    .addColumn('source_search', 'text', (c) =>
      c.notNull().check(sql`source_search in ('none', 'working', 'failed')`),
    )
    .addColumn('searched_at', 'timestamptz')
    .addColumn('sources', 'jsonb', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('course_lessons_course_idx')
    .on('course_lessons')
    .columns(['school_id', 'course_id'])
    .execute();

  await db.schema
    .createTable('course_classes')
    .addColumn('course_id', 'text', (c) => c.notNull().references('courses.id').onDelete('cascade'))
    .addColumn('class_id', 'text', (c) => c.notNull().references('classes.id').onDelete('cascade'))
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addPrimaryKeyConstraint('course_classes_pk', ['course_id', 'class_id'])
    .execute();
  await db.schema
    .createIndex('course_classes_class_idx')
    .on('course_classes')
    .columns(['school_id', 'class_id'])
    .execute();

  await db.schema
    .createTable('course_attempts')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('course_id', 'text', (c) => c.notNull().references('courses.id').onDelete('cascade'))
    .addColumn('lesson_id', 'text', (c) =>
      c.notNull().references('course_lessons.id').onDelete('cascade'),
    )
    .addColumn('student_id', 'text', (c) =>
      c.notNull().references('students.id').onDelete('cascade'),
    )
    .addColumn('answers', 'jsonb', (c) => c.notNull())
    .addColumn('score', 'integer', (c) => c.notNull())
    .addColumn('total', 'integer', (c) => c.notNull())
    .addColumn('at', 'timestamptz', (c) => c.notNull())
    .addCheckConstraint('course_attempts_score_check', sql`score >= 0 and score <= total`)
    .execute();
  await db.schema
    .createIndex('course_attempts_course_idx')
    .on('course_attempts')
    .columns(['school_id', 'course_id', 'at'])
    .execute();
  await db.schema
    .createIndex('course_attempts_student_idx')
    .on('course_attempts')
    .columns(['school_id', 'student_id', 'at'])
    .execute();

  await db.schema
    .createTable('course_ai_uses')
    .addColumn('id', 'text', (c) => c.primaryKey())
    .addColumn('school_id', 'text', (c) => c.notNull().references('schools.id'))
    .addColumn('teacher_id', 'text', (c) => c.notNull().references('users.id').onDelete('cascade'))
    .addColumn('kind', 'text', (c) => c.notNull().check(sql`kind in ('picture', 'sources')`))
    .addColumn('at', 'timestamptz', (c) => c.notNull())
    .execute();
  await db.schema
    .createIndex('course_ai_uses_teacher_idx')
    .on('course_ai_uses')
    .columns(['teacher_id', 'kind', 'at'])
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable('course_ai_uses').execute();
  await db.schema.dropTable('course_attempts').execute();
  await db.schema.dropTable('course_classes').execute();
  await db.schema.dropTable('course_lessons').execute();
  await db.schema.dropTable('courses').execute();
}
